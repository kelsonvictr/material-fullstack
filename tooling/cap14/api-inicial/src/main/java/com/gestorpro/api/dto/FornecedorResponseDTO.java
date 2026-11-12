package com.gestorpro.api.dto;

public record FornecedorResponseDTO(
        Long id,
        String nome,
        String cnpj,
        String categoria,
        String telefone
) {
}
