# Backend: jar host'ta derlenir (.\scripts\maven.ps1 -DskipTests package), burada sadece calisir.
FROM eclipse-temurin:21-jre
# Windows kok sertifikalari (antivirus/proxy HTTPS'i yeniden imzaliyor -> Google Routes PKIX hatasi olmasin)
COPY docker/certs/ /tmp/certs/
RUN for f in /tmp/certs/*.crt; do \
      keytool -importcert -noprompt -cacerts -storepass changeit -alias "win-$(basename $f .crt)" -file "$f" >/dev/null 2>&1 || true; \
    done && rm -rf /tmp/certs
WORKDIR /app
COPY target/social-0.0.1-SNAPSHOT.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
