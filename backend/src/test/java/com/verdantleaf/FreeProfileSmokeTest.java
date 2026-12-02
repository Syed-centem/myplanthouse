package com.verdantleaf;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "FREE_DB_PATH=./target/h2-smoke-db",
        "JWT_SECRET=TestSecretKeyForMyPlantHouseSmokeVerificationMustBe64CharactersLong1234"
})
@AutoConfigureMockMvc
@ActiveProfiles("free")
class FreeProfileSmokeTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void bootsWithH2AndServesHealthCatalogAndKeylessAi() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));

        mockMvc.perform(get("/api/products").param("size", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(77));

        mockMvc.perform(post("/api/ai/chat")
                        .contentType("application/json")
                        .content("{\"message\":\"beginner pet safe plant\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reply").isNotEmpty());

        mockMvc.perform(post("/api/auth/register")
                        .contentType("application/json")
                        .content("{\"fullName\":\"Smoke Tester\",\"email\":\"smoketest@myplanthouse.com\",\"password\":\"SmokeTest@123\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.email").value("smoketest@myplanthouse.com"))
                .andExpect(jsonPath("$.user.leafPoints").value(100));
    }
}
