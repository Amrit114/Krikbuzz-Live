# Stage 1: Build Spring Boot JAR with Maven Wrapper
FROM eclipse-temurin:17-jdk AS build
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw
COPY src ./src
RUN ./mvnw -B -DskipTests clean package

# Stage 2: Minimal runtime image
FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
ENV PORT=8085
EXPOSE 8085
HEALTHCHECK --interval=20s --timeout=5s --retries=3 CMD curl -fsS http://localhost:${PORT:-8085}/api/health || exit 1
ENTRYPOINT ["sh", "-c", "java -jar app.jar --server.port=${PORT:-8085}"]
