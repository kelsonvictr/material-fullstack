package com.gestorpro.api.service;

import com.gestorpro.api.dto.FornecedorRequestDTO;
import com.gestorpro.api.dto.FornecedorResponseDTO;
import com.gestorpro.api.model.Fornecedor;
import com.gestorpro.api.repository.FornecedorRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class FornecedorService {

    private final FornecedorRepository fornecedorRepository;

    public FornecedorResponseDTO cadastrar(FornecedorRequestDTO dto) {
        Fornecedor fornecedor = new Fornecedor();
        fornecedor.setNome(dto.nome());
        fornecedor.setCnpj(dto.cnpj());
        fornecedor.setCategoria(dto.categoria());
        fornecedor.setTelefone(dto.telefone());

        Fornecedor salvo = fornecedorRepository.save(fornecedor);
        return paraResposta(salvo);
    }

    public List<FornecedorResponseDTO> listar() {
        List<Fornecedor> fornecedores = fornecedorRepository.findAll();
        return fornecedores.stream()
                .map(fornecedor -> paraResposta(fornecedor))
                .toList();
    }

    public FornecedorResponseDTO buscar(Long id) {
        Fornecedor fornecedor = buscarOuFalhar(id);
        return paraResposta(fornecedor);
    }

    public FornecedorResponseDTO atualizar(Long id, FornecedorRequestDTO dto) {
        Fornecedor fornecedor = buscarOuFalhar(id);
        fornecedor.setNome(dto.nome());
        fornecedor.setCnpj(dto.cnpj());
        fornecedor.setCategoria(dto.categoria());
        fornecedor.setTelefone(dto.telefone());

        Fornecedor salvo = fornecedorRepository.save(fornecedor);
        return paraResposta(salvo);
    }

    public void excluir(Long id) {
        if (!fornecedorRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Fornecedor não encontrado");
        }
        fornecedorRepository.deleteById(id);
    }

    private Fornecedor buscarOuFalhar(Long id) {
        return fornecedorRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Fornecedor não encontrado"));
    }

    private FornecedorResponseDTO paraResposta(Fornecedor fornecedor) {
        return new FornecedorResponseDTO(
                fornecedor.getId(),
                fornecedor.getNome(),
                fornecedor.getCnpj(),
                fornecedor.getCategoria(),
                fornecedor.getTelefone()
        );
    }
}
