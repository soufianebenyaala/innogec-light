# Construction
FROM maven:3.9-eclipse-temurin-25 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src src
# Les tests demandent Docker : ils tournent avant, avec « ./mvnw verify ».
RUN mvn -q -B package -DskipTests

# Exécution
FROM eclipse-temurin:25-jre
RUN useradd --system --no-create-home innogec
USER innogec
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
