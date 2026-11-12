package com.gestorpro.api.controller;

import com.gestorpro.api.dto.FornecedorRequestDTO;
import com.gestorpro.api.dto.FornecedorResponseDTO;
import com.gestorpro.api.service.FornecedorService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/fornecedores")
@RequiredArgsConstructor
public class FornecedorController {

    private final FornecedorService fornecedorService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FornecedorResponseDTO cadastrar(@RequestBody @Valid FornecedorRequestDTO dto) {
        return fornecedorService.cadastrar(dto);
    }

    @GetMapping
    @ResponseStatus(HttpStatus.OK)
    public List<FornecedorResponseDTO> listar() {
        return fornecedorService.listar();
    }

    @GetMapping("/{id}")
    @ResponseStatus(HttpStatus.OK)
    public FornecedorResponseDTO buscar(@PathVariable Long id) {
        return fornecedorService.buscar(id);
    }

    @PutMapping("/{id}")
    @ResponseStatus(HttpStatus.OK)
    public FornecedorResponseDTO atualizar(@PathVariable Long id, @RequestBody @Valid FornecedorRequestDTO dto) {
        return fornecedorService.atualizar(id, dto);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id) {
        fornecedorService.excluir(id);
    }
}
