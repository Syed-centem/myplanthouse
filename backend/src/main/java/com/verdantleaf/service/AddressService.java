package com.verdantleaf.service;

import com.verdantleaf.dto.AddressDtos.*;
import com.verdantleaf.entity.Address;
import com.verdantleaf.entity.User;
import com.verdantleaf.exception.ApiException;
import com.verdantleaf.repository.AddressRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AddressService {

    private final AddressRepository addressRepository;
    private final AuthService authService;

    @Transactional(readOnly = true)
    public List<AddressDto> getUserAddresses(Long userId) {
        return addressRepository.findByUserIdOrderByDefaultAddressDescIdDesc(userId).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public AddressDto createAddress(Long userId, AddressRequest req) {
        User user = authService.getActiveUser(userId);
        if (req.defaultAddress()) {
            clearDefaults(userId);
        }
        Address address = Address.builder()
                .user(user)
                .recipientName(req.recipientName().trim())
                .phone(req.phone().trim())
                .line1(req.line1().trim())
                .line2(req.line2() != null ? req.line2().trim() : null)
                .city(req.city().trim())
                .state(req.state().trim())
                .pincode(req.pincode().trim())
                .label(req.label() != null && !req.label().isBlank() ? req.label().trim() : "Home")
                .defaultAddress(req.defaultAddress())
                .build();
        return toDto(addressRepository.save(address));
    }

    @Transactional
    public AddressDto updateAddress(Long userId, Long id, AddressRequest req) {
        Address address = addressRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Address not found."));
        if (req.defaultAddress()) {
            clearDefaults(userId);
        }
        address.setRecipientName(req.recipientName().trim());
        address.setPhone(req.phone().trim());
        address.setLine1(req.line1().trim());
        address.setLine2(req.line2() != null ? req.line2().trim() : null);
        address.setCity(req.city().trim());
        address.setState(req.state().trim());
        address.setPincode(req.pincode().trim());
        address.setLabel(req.label() != null && !req.label().isBlank() ? req.label().trim() : "Home");
        address.setDefaultAddress(req.defaultAddress());
        return toDto(addressRepository.save(address));
    }

    @Transactional
    public void deleteAddress(Long userId, Long id) {
        Address address = addressRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Address not found."));
        addressRepository.delete(address);
    }

    private void clearDefaults(Long userId) {
        List<Address> existing = addressRepository.findByUserIdOrderByDefaultAddressDescIdDesc(userId);
        for (Address a : existing) {
            if (a.isDefaultAddress()) {
                a.setDefaultAddress(false);
                addressRepository.save(a);
            }
        }
    }

    private AddressDto toDto(Address a) {
        return new AddressDto(
                a.getId(),
                a.getRecipientName(),
                a.getPhone(),
                a.getLine1(),
                a.getLine2(),
                a.getCity(),
                a.getState(),
                a.getPincode(),
                a.getLabel(),
                a.isDefaultAddress()
        );
    }
}
