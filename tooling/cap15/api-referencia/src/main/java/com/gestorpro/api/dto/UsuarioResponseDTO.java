package com.gestorpro.api.dto;

import com.gestorpro.api.model.Role;

public record UsuarioResponseDTO(
        Long id,
        String nome,
        String email,
        Role role
) {
}
