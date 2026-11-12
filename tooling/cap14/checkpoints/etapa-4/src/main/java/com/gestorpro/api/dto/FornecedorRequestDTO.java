package com.gestorpro.api.dto;

import jakarta.validation.constraints.NotBlank;

public record FornecedorRequestDTO(
        @NotBlank(message = "O nome é obrigatório")
        String nome,

        @NotBlank(message = "O CNPJ é obrigatório")
        String cnpj,

        @NotBlank(message = "A categoria é obrigatória")
        String categoria,

        String telefone
) {
}
