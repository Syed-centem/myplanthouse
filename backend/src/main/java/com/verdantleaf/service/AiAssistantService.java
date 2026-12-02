package com.verdantleaf.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.verdantleaf.dto.CommerceDtos.*;
import com.verdantleaf.dto.ProductDtos.ProductSummaryDto;
import com.verdantleaf.entity.Order;
import com.verdantleaf.entity.Product;
import com.verdantleaf.repository.OrderRepository;
import com.verdantleaf.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class AiAssistantService {

    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final ProductService productService;
    private final ObjectMapper objectMapper;

    @Value("${app.ai.gemini-api-key:}")
    private String geminiApiKey;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    @Transactional(readOnly = true)
    public AiChatResponse chat(Long userId, AiChatRequest req) {
        String rawMsg = req.message() != null ? req.message().trim() : "";
        String symptoms = req.symptoms() != null ? req.symptoms().trim() : "";
        String combined = (rawMsg + " " + symptoms).trim();
        String lower = combined.toLowerCase();
        String mode = req.mode() != null ? req.mode().trim().toUpperCase() : "CHAT";

        // 1. Order tracking shortcut
        if ("TRACK".equals(mode) || lower.contains("track my order") || lower.contains("where is my order")) {
            return handleOrderTracking(userId);
        }

        // 2. Onboarding / How to order walkthrough
        if (lower.contains("how do i order") || lower.contains("how to order") || lower.contains("how to pay") || lower.contains("how to use")) {
            List<ProductSummaryDto> picks = productService.searchProducts(null, null, null, null, null, null, null, null, null, null, true, null, "featured", 0, 3).getContent();
            return new AiChatResponse(
                    "Ordering from MyPlantHouse takes less than 60 seconds:\n1. Pick any plant, planter, or care kit and tap **Add to Bag**.\n2. Open your Bag Drawer (top-right) and apply **GREEN20** (20% off ₹999+) or **PLANT100** (₹100 off ₹499+).\n3. Click **Proceed to Checkout**, pick your address, choose **Cash on Delivery** or **Instant Demo / Razorpay Checkout**.\n4. Track every stage from Packed to Delivered in your Account.",
                    "local-botanist",
                    picks,
                    List.of(
                            new AiNavPill("Explore Conservatory →", "/shop"),
                            new AiNavPill("Build a Custom Bundle →", "/bundle-builder"),
                            new AiNavPill("Go to Checkout →", "/checkout")
                    ),
                    List.of("Free Eco-Crate shipping unlocks automatically at ₹999+", "14-day live-arrival guarantee on every plant")
            );
        }

        // 3. Gather live MySQL catalog grounding
        List<ProductSummaryDto> matchedProducts = findGroundedProducts(lower, mode);
        List<AiNavPill> navPills = buildNavPills(lower, mode);
        List<String> careSteps = buildCareSteps(lower, mode, req.imageBase64() != null && !req.imageBase64().isBlank());

        String catalogSummary = matchedProducts.stream()
                .map(p -> String.format("- %s (%s) — ₹%s, Light: %s, Care: %s, PetSafe: %s",
                        p.name(), p.categoryName(), p.basePrice().intValue(), p.sunlight(), p.careLevel(), p.petFriendly()))
                .reduce((a, b) -> a + "\n" + b)
                .orElse("77+ indoor plants, outdoor plants, organic fertilizers, potting mixes, ceramic planters, and tools.");

        String systemPrompt = "You are MyPlantHouse AI, a warm, knowledgeable luxury botanical concierge for MyPlantHouse (an Indian online plant & gardening store). "
                + "Prices are in INR (₹). Promo codes: GREEN20 (20% off ₹999+), PLANT100 (₹100 off ₹499+), FREESHIP (free shipping ₹299+), JUNGLE15/JUNGLE20 (bundle discounts). "
                + "Answer concisely in 2-4 helpful sentences grounded ONLY in these matching MyPlantHouse products:\n" + catalogSummary;

        String userPrompt = combined.isBlank() ? "Recommend great beginner indoor plants and care tips." : combined;

        // 4. Try Gemini (if configured), else keyless Pollinations AI, else deterministic fallback
        if (geminiApiKey != null && !geminiApiKey.isBlank()) {
            String geminiReply = callGemini(systemPrompt, userPrompt, req.imageBase64());
            if (geminiReply != null) {
                return new AiChatResponse(geminiReply, "gemini", matchedProducts, navPills, careSteps);
            }
        }

        String pollinationsReply = callPollinations(systemPrompt, userPrompt);
        if (pollinationsReply != null) {
            return new AiChatResponse(pollinationsReply, "pollinations", matchedProducts, navPills, careSteps);
        }

        String fallbackReply = buildDeterministicReply(lower, mode, matchedProducts, req.imageBase64() != null && !req.imageBase64().isBlank());
        return new AiChatResponse(fallbackReply, "local-botanist", matchedProducts, navPills, careSteps);
    }

    public AiCopyResponse generateProductCopy(AiCopyRequest req) {
        String name = req.name().trim();
        String bot = req.botanicalName() != null ? req.botanicalName().trim() : "";
        String cat = req.categoryName() != null ? req.categoryName().trim() : "Botanical";
        String sun = req.sunlight() != null ? req.sunlight() : "BRIGHT_INDIRECT";
        String care = req.careLevel() != null ? req.careLevel() : "BEGINNER";

        String prompt = String.format(
                "Write concise luxury botanical e-commerce product copy for '%s' (%s, Category: %s, Sunlight: %s, Care: %s, PetFriendly: %s). "
                + "Return strict JSON with keys: shortDescription (max 140 chars), description (2 rich sentences), humidity, temperatureRange, soilType.",
                name, bot, cat, sun, care, req.petFriendly()
        );

        String aiText = (geminiApiKey != null && !geminiApiKey.isBlank())
                ? callGemini("You return pure JSON only without markdown fences.", prompt, null)
                : callPollinations("You return pure JSON only without markdown fences.", prompt);

        String engine = (geminiApiKey != null && !geminiApiKey.isBlank()) ? "gemini" : "pollinations";
        if (aiText != null) {
            try {
                String cleaned = aiText.replace("```json", "").replace("```", "").trim();
                int start = cleaned.indexOf('{');
                int end = cleaned.lastIndexOf('}');
                if (start >= 0 && end > start) {
                    JsonNode node = objectMapper.readTree(cleaned.substring(start, end + 1));
                    if (node.has("shortDescription") && node.has("description")) {
                        return new AiCopyResponse(
                                node.path("shortDescription").asText(),
                                node.path("description").asText(),
                                node.path("humidity").asText("45% - 65%"),
                                node.path("temperatureRange").asText("18°C - 30°C"),
                                node.path("soilType").asText("Chunky Organic Potting Blend"),
                                engine
                        );
                    }
                }
            } catch (Exception ignored) {
                // Fall through to deterministic copywriter
            }
        }

        String petPhrase = req.petFriendly() ? "100% non-toxic for curious cats and dogs" : "architectural statement foliage";
        String shortDesc = String.format("Curated %s specimen featuring %s for %s homes.",
                name, petPhrase, care.toLowerCase());
        String fullDesc = String.format("Greenhouse-acclimated %s%s grown in peat-free organic substrate for resilient roots and lush foliage. Thrives with %s exposure and ships in MyPlantHouse's breathable zero-plastic eco-crate.",
                name, bot.isBlank() ? "" : " (" + bot + ")", sun.toLowerCase().replace('_', ' '));

        return new AiCopyResponse(
                shortDesc.length() > 340 ? shortDesc.substring(0, 340) : shortDesc,
                fullDesc,
                "45% - 65%",
                "18°C - 30°C",
                "Universal Organic Potting Blend",
                "local-botanist"
        );
    }

    private AiChatResponse handleOrderTracking(Long userId) {
        if (userId == null) {
            return new AiChatResponse(
                    "Sign in to your MyPlantHouse account to see live step-by-step crate tracking (`Placed` → `Confirmed` → `Packed` → `Shipped` → `Delivered`).",
                    "local-botanist",
                    List.of(),
                    List.of(new AiNavPill("Sign In to Track Orders →", "/auth"), new AiNavPill("View Account →", "/account")),
                    List.of("Orders ship inside insulated, ventilated eco-crates", "Need help? You can cancel or request returns directly in Account")
            );
        }

        List<Order> orders = orderRepository.findByUserIdOrderByCreatedAtDesc(userId);
        if (orders.isEmpty()) {
            List<ProductSummaryDto> picks = productService.searchProducts(null, null, null, null, null, null, null, null, null, null, true, null, "featured", 0, 3).getContent();
            return new AiChatResponse(
                    "You haven't placed a botanical order yet! Explore our bestsellers below or build a discounted Indoor Jungle Box.",
                    "local-botanist",
                    picks,
                    List.of(new AiNavPill("Explore Shop →", "/shop"), new AiNavPill("Build a Custom Bundle →", "/bundle-builder")),
                    List.of()
            );
        }

        Order latest = orders.get(0);
        return new AiChatResponse(
                String.format("Your latest order **%s** (₹%s) is currently **%s** (%s). %s",
                        latest.getOrderNumber(),
                        latest.getTotalAmount().intValue(),
                        latest.getStatus().name().replace('_', ' '),
                        latest.getPaymentStatus().name(),
                        latest.getTrackingNotes() != null ? latest.getTrackingNotes() : ""),
                "local-botanist",
                List.of(),
                List.of(new AiNavPill("View Full Order Timeline →", "/account?tab=orders")),
                List.of("1-Click 'Buy Again' is available inside your Order History")
        );
    }

    private List<ProductSummaryDto> findGroundedProducts(String lower, String mode) {
        if ("DIAGNOSE".equals(mode) || lower.contains("yellow") || lower.contains("brown") || lower.contains("pest")
                || lower.contains("gnat") || lower.contains("sick") || lower.contains("wilt") || lower.contains("rot")) {
            List<Product> remedies = productRepository.findByIdInAndActiveTrue(List.of(18L, 19L, 20L, 76L));
            return remedies.stream().limit(4).map(productService::toSummaryDto).toList();
        }

        if (lower.contains("gift") || lower.contains("under 999") || lower.contains("under 1000")) {
            return productService.searchProducts(null, null, null, null, null, null, null, null,
                    null, new BigDecimal("999.00"), true, null, "rating", 0, 4).getContent();
        }
        if (lower.contains("pet") || lower.contains("cat") || lower.contains("dog")) {
            return productService.searchProducts(null, null, null, null, true, null, null, null,
                    null, null, null, null, "rating", 0, 4).getContent();
        }
        if (lower.contains("low light") || lower.contains("dark") || lower.contains("bedroom") || lower.contains("shade")) {
            return productService.searchProducts(null, null, "LOW_LIGHT", null, null, null, null, null,
                    null, null, null, null, "rating", 0, 4).getContent();
        }
        if (lower.contains("outdoor") || lower.contains("balcony") || lower.contains("terrace") || lower.contains("flower") || lower.contains("herb")) {
            return productService.searchProducts(null, "outdoor-plants", null, null, null, null, null, null,
                    null, null, null, null, "rating", 0, 4).getContent();
        }
        if (lower.contains("pot") || lower.contains("planter") || lower.contains("ceramic") || lower.contains("terracotta")) {
            return productService.searchProducts(null, "ceramic-planters", null, null, null, null, null, null,
                    null, null, null, null, "featured", 0, 4).getContent();
        }
        if (lower.contains("soil") || lower.contains("fertilizer") || lower.contains("compost") || lower.contains("feed")) {
            return productService.searchProducts(null, "fertilizers", null, null, null, null, null, null,
                    null, null, null, null, "featured", 0, 4).getContent();
        }
        if (lower.contains("beginner") || lower.contains("easy") || lower.contains("pick a plant")) {
            return productService.searchProducts(null, "indoor-plants", null, null, null, null, null, "BEGINNER",
                    null, null, true, null, "rating", 0, 4).getContent();
        }

        // Keyword search fallback
        String[] words = lower.replaceAll("[^a-z0-9 ]", " ").split("\\s+");
        for (String w : words) {
            if (w.length() >= 4 && !List.of("what", "which", "best", "plant", "plants", "show", "need", "help", "with", "want", "please").contains(w)) {
                List<ProductSummaryDto> hits = productService.searchProducts(w, null, null, null, null, null, null, null,
                        null, null, null, null, "featured", 0, 4).getContent();
                if (!hits.isEmpty()) return hits;
            }
        }

        return productRepository.findAll(PageRequest.of(0, 4)).getContent().stream()
                .map(productService::toSummaryDto)
                .toList();
    }

    private List<AiNavPill> buildNavPills(String lower, String mode) {
        List<AiNavPill> pills = new ArrayList<>();
        if (lower.contains("pet")) pills.add(new AiNavPill("Browse Pet-Safe Plants →", "/shop?petFriendly=true"));
        if (lower.contains("low light") || lower.contains("dark")) pills.add(new AiNavPill("Browse Low-Light Plants →", "/shop?sunlight=LOW_LIGHT"));
        if (lower.contains("gift") || lower.contains("bundle")) pills.add(new AiNavPill("Build a Custom Gift Box →", "/bundle-builder"));
        if ("DIAGNOSE".equals(mode)) pills.add(new AiNavPill("Shop Organic Remedies →", "/shop?category=fertilizers"));
        pills.add(new AiNavPill("Open Side-by-Side Comparator →", "/compare"));
        pills.add(new AiNavPill("Explore Full Catalog →", "/shop"));
        return pills.stream().limit(3).toList();
    }

    private List<String> buildCareSteps(String lower, String mode, boolean hasImage) {
        if ("DIAGNOSE".equals(mode) || hasImage || lower.contains("yellow") || lower.contains("brown") || lower.contains("pest") || lower.contains("sick")) {
            List<String> steps = new ArrayList<>();
            if (lower.contains("yellow")) {
                steps.add("Check top 2 inches of soil—yellowing lower leaves usually signal overwatering or compacted soil.");
                steps.add("Switch to aerated Chunky Coco-Perlite Mix and verify moisture before watering with a 3-in-1 Probe.");
            } else if (lower.contains("brown")) {
                steps.add("Crispy brown tips indicate dry indoor air or mineral buildup in tap water.");
                steps.add("Mist foliage 2–3× weekly and feed gently with Seaweed Liquid Kelp Tonic.");
            } else if (lower.contains("pest") || lower.contains("gnat") || lower.contains("bug")) {
                steps.add("Isolate the plant and top-dress soil with Cold-Pressed Neem Cake Pellets to block fungus gnats.");
                steps.add("Wipe leaf undersides clean and let the top inch of soil dry between waterings.");
            } else {
                steps.add("Inspect roots and drainage holes to confirm no standing water sits in the saucer.");
                steps.add("Trim damaged leaves cleanly and replenish nutrients with Seaweed Kelp Tonic.");
            }
            return steps;
        }
        return List.of();
    }

    private String buildDeterministicReply(String lower, String mode, List<ProductSummaryDto> products, boolean hasImage) {
        if ("DIAGNOSE".equals(mode) || hasImage || lower.contains("yellow") || lower.contains("brown") || lower.contains("pest") || lower.contains("sick")) {
            return "Based on those plant symptoms, check soil drainage first and avoid watering until the top 2 inches feel dry. I've matched our botanist-approved recovery essentials below—you can add any directly to your bag!";
        }
        if (lower.contains("gift") || lower.contains("under 999")) {
            return "Here are our highest-rated botanical gifts under ₹999! You can also select Eco-Wrap (₹49) and a handwritten gift note right at checkout, or mix your own box in the Bundle Builder.";
        }
        if (lower.contains("pet")) {
            return "These gorgeous specimens are 100% non-toxic and pet-safe around curious cats and dogs. Tap any card to add to bag or compare side-by-side.";
        }
        if (lower.contains("beginner") || lower.contains("easy")) {
            return "Welcome to plant parenthood! These hardy, forgiving indoor favourites thrive even if you miss a watering—plus every order includes a 14-day live-arrival guarantee.";
        }
        if (!products.isEmpty()) {
            return "Here are my top MyPlantHouse matches curated from our live conservatory stock. You can add them in 1 click, compare specs, or ask me about sunlight and watering!";
        }
        return "I can help you pick beginner-friendly plants, diagnose yellow leaves, suggest gifts under ₹999, or track your order. Tap any quick chip below to begin!";
    }

    private String callGemini(String systemPrompt, String userPrompt, String imageBase64) {
        try {
            List<Map<String, Object>> parts = new ArrayList<>();
            parts.add(Map.of("text", systemPrompt + "\n\nCustomer request: " + userPrompt));

            if (imageBase64 != null && !imageBase64.isBlank()) {
                String base64Payload = imageBase64.contains(",") ? imageBase64.split(",", 2)[1] : imageBase64;
                String mimeType = "image/jpeg";
                if (imageBase64.startsWith("data:image/png")) mimeType = "image/png";
                else if (imageBase64.startsWith("data:image/webp")) mimeType = "image/webp";
                parts.add(Map.of("inlineData", Map.of("mimeType", mimeType, "data", base64Payload)));
            }

            Map<String, Object> body = Map.of(
                    "contents", List.of(Map.of("parts", parts)),
                    "generationConfig", Map.of("temperature", 0.5, "maxOutputTokens", 320)
            );
            String json = objectMapper.writeValueAsString(body);
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + geminiApiKey))
                    .header("Content-Type", "application/json")
                    .timeout(Duration.ofSeconds(10))
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 200) {
                JsonNode root = objectMapper.readTree(response.body());
                String text = root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText();
                if (text != null && !text.isBlank()) return text.trim();
            }
        } catch (Exception ex) {
            log.debug("Gemini fallback triggered: {}", ex.getMessage());
        }
        return null;
    }

    private String callPollinations(String systemPrompt, String userPrompt) {
        try {
            String fullPrompt = systemPrompt + "\n\nUser: " + userPrompt + "\nReply warmly and concisely:";
            String encoded = URLEncoder.encode(fullPrompt.length() > 1400 ? fullPrompt.substring(0, 1400) : fullPrompt, StandardCharsets.UTF_8);
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://text.pollinations.ai/" + encoded))
                    .header("User-Agent", "MyPlantHouse/1.0")
                    .timeout(Duration.ofSeconds(7))
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 200 && response.body() != null && !response.body().isBlank() && !response.body().contains("<html")) {
                return response.body().trim();
            }
        } catch (Exception ex) {
            log.debug("Pollinations fallback triggered: {}", ex.getMessage());
        }
        return null;
    }
}
