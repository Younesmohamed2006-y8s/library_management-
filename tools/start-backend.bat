@echo off
rem Starts the Spring Boot backend on port 8082 (library_management @ MySQL 3307).
cd /d "%~dp0..\backend"
set "SERVER_PORT=8082"
set "DB_URL=jdbc:mysql://127.0.0.1:3307/library_management?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC&characterEncoding=UTF-8"
set "DB_USERNAME=library_user"
set "DB_PASSWORD=library_pass"
"%~dp0apache-maven-3.9.9\bin\mvn.cmd" -B spring-boot:run
