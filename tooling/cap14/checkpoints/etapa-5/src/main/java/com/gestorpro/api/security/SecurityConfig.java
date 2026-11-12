package com.gestorpro.api.security;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(sessao -> sessao.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(rotas -> rotas
                        .requestMatchers(HttpMethod.POST, "/auth/registrar", "/auth/login").permitAll()
                        .requestMatchers("/error").permitAll()
                        // matriz de permissões: a primeira regra que combina com a requisição é a que vale
                        .requestMatchers(HttpMethod.GET, "/fornecedores/**", "/produtos/**", "/clientes/**").hasAnyRole("VENDEDOR", "ESTOQUISTA", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/clientes/**").hasAnyRole("VENDEDOR", "ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/clientes/**").hasAnyRole("VENDEDOR", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/produtos/**").hasAnyRole("ESTOQUISTA", "ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/produtos/**").hasAnyRole("ESTOQUISTA", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/fornecedores/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/fornecedores/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/fornecedores/**", "/produtos/**", "/clientes/**").hasRole("ADMIN")
                        .requestMatchers("/usuarios/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, "/auth/eu").hasAnyRole("VENDEDOR", "ESTOQUISTA", "ADMIN")
                        .anyRequest().authenticated())
                .exceptionHandling(erros -> erros
                        .authenticationEntryPoint((request, response, erro) -> {
                            response.setStatus(401);
                            response.setContentType("application/json");
                            response.setCharacterEncoding("UTF-8");
                            response.getWriter().write(
                                    "{\"status\":401,\"erro\":\"Não autenticado\","
                                            + "\"mensagem\":\"Envie um token válido no cabeçalho Authorization\"}");
                        })
                        .accessDeniedHandler((request, response, erro) -> {
                            response.setStatus(403);
                            response.setContentType("application/json");
                            response.setCharacterEncoding("UTF-8");
                            response.getWriter().write(
                                    "{\"status\":403,\"erro\":\"Acesso negado\","
                                            + "\"mensagem\":\"Seu cargo não permite esta ação\"}");
                        }))
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
