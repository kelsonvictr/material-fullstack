package com.gestorpro.api.dto;

import com.gestorpro.api.model.Role;
import jakarta.validation.constraints.NotNull;

public record RoleRequestDTO(
        @NotNull(message = "A role é obrigatória")
        Role role
) {
}
