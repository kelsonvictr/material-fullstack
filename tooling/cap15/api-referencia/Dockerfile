# Etapa 1: compila o projeto com o Maven Wrapper e o JDK 21
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app

# Copia primeiro só o que define as dependências (aproveita o cache do Docker)
COPY mvnw pom.xml ./
COPY .mvn .mvn
RUN chmod +x mvnw && ./mvnw -B -q dependency:go-offline

# Agora copia o código e gera o .jar, sem rodar os testes
COPY src src
RUN ./mvnw -B -q package -DskipTests

# Etapa 2: só executa o .jar com um JRE 21 leve
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
