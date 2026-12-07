# minipedidos

**minipedidos** es un proyecto de microservicios que gestiona pedidos a través de una arquitectura basada en mensajería utilizando **RabbitMQ** y **Kafka**. Ambos microservicios utilizan simultáneamente ambos sistemas de mensajería para procesar el ciclo completo de los pedidos. El sistema procesa pedidos entrantes, los encola para su procesamiento, y gestiona los mensajes no entregados mediante colas Dead Letter (DLQ).

## Arquitectura

El proyecto incluye dos microservicios Java Spring Boot que comparten la misma topología de mensajería, cada uno optimizado para un componente diferente de la arquitectura:

### Arquitectura de Mensajería Compartida

Ambos microservicios utilizan la misma infraestructura de colas y exchanges:

- **Exchange principal**: `pedidos.exchange` - receive incoming orders (default type en RabbitMQ)
- **Cola principal**: `pedidos.cola` - main queue for incoming orders
- **Dead Letter Exchange**: `pedidos.dlx` - dead letter exchange
- **Dead Letter Queue**: `pedidos.dlq` - dead letter queue for failed messages
- **Binding**: La cola principal tiene una política de dead-letter que enruta automáticamente los mensajes fallidos al DLX
- **Routing keys**: `pedidos.nuevo` para la cola principal, `pedidos.error` para la DLQ

### Microservicio Kafka
- Procesa pedidos a través del topic Kafka `pedidos` con 3 particiones y factor de replicación 3
- Publica resultados en el topic `pedidos-procesados`
- Forma parte de un clúster Kafka de 3 brokers (kafka-1, kafka-2, kafka-3) con replicación
- Configuración en `kafka/src/main/resources/application.properties`
- Usa Spring Kafka Streams para el procesamiento

### Microservicio RabbitMQ
- Procesa pedidos a través de la cola RabbitMQ `pedidos.cola`
- Maneja mensajes fallidos mediante DLQ/DLX automática
- Configuración en `rabbitmq/src/main/resources/application.properties`
- Utiliza el exchange y binding configurados con reintentos automáticos de Spring Boot

### Cluster Kafka
- **Clúster de 3 brokers** (kafka-1, kafka-2, kafka-3) con replicación de 3 factores
- **Topics**: `pedidos` (3 particiones) y `pedidos-procesados`
- **Interfaz de administración**: kafka-ui en el puerto 8081
- Configuración en `kafka/src/main/resources/application.properties`

## Estructura del Proyecto

```
.
├── docker-compose.yml       # Infraestructura: RabbitMQ + Kafka cluster + kafka-ui
├── setup.sh               # Script de configuración de RabbitMQ (colas, exchanges, políticas)
├── reqs.md                # Requisitos y buenas prácticas
├── README.md              # Esta documentación
├── .gitignore
├── frontend/              # Aplicación React + Vite
│   ├── src/
│   │   ├── api/           # Llamadas al backend
│   │   ├── auth/          # Flujo de login con IDaaS
│   │   ├── components/    # Componentes reutilizables
│   │   └── pages/         # Páginas de la aplicación
│   └── package.json
├── kafka/                 # Módulo Spring Boot Kafka
│   ├── pom.xml            # Dependencias: Spring Boot, Kafka, JPA, Testcontainers
│   ├── src/               # Código fuente: controladores, servicios, configuración Kafka/RabbitMQ
│   ├── data/              # Base de datos H2 persistente
│   ├── mvnw
│   └── application.properties  # Configuración Kafka y aplicación
└── rabbitmq/              # Módulo Spring Boot RabbitMQ
    ├── pom.xml            # Dependencias: Spring Boot, RabbitMQ
    ├── src/               # Código fuente: controladores, servicios, configuración RabbitMQ/Kafka
    ├── data/              # Base de datos H2 persistente
    ├── mvnw
    └── application.properties  # Configuración RabbitDB y aplicación
```

## Tecnologías

- **Backend**: Two Spring Boot modules (Java 17)
- **Mensajería**: Apache Kafka + RabbitMQ (ambos usados por ambos microservicios)
- **Base de datos**: H2 (persistente en archivos, también configurable para Cloud)
- **Seguridad**: Spring Security (resource server OAuth2) validando el JWT de Microsoft Entra ID
- **Frontend**: React, Vite
- **Contenedores**: Docker + Docker Compose
- **Build**: Maven con wrappers `mvnw`

## Seguridad (Microsoft Entra ID)

Los dos microservicios son **resource servers** de OAuth2 con Spring Security: toda petición a `/api/**` debe llevar un access token de Microsoft Entra ID en `Authorization: Bearer <jwt>`. Spring Security valida la firma (JWKS del tenant), el `iss` y el `aud` del token.

Archivos clave:

- `kafka/src/main/java/com/minipedidos/config/SecurityConfig.java`: cadena de filtros del microservicio Kafka
- `rabbitmq/src/main/java/com/minipedidos/config/SecurityConfig.java`: cadena de filtros del microservicio RabbitMQ
- `frontend/src/auth/msal.js`: configuración MSAL y obtención del access token

### Reglas de acceso

| Ruta | Acceso |
|---|---|
| `/actuator/health`, `/actuator/health/**`, `/actuator/info` | sin token (health check del ALB) |
| `/api/**` | token de Entra ID obligatorio |
| Cualquier otra ruta | token obligatorio |

### Variables de entorno

Backend (`kafka/.../application.properties` y `rabbitmq/.../application.properties`). Todos los valores tienen default local, así que la app arranca sin configurar nada:

| Variable | Descripción | Default |
|---|---|---|
| `AZURE_TENANT_ID` | Tenant (directorio) de Entra ID | `6ee124ad-b988-4f3b-80f7-4c04da218a10` |
| `AZURE_ISSUER_URI` | Issuer completo. Si existe, tiene prioridad sobre `AZURE_TENANT_ID` | `https://login.microsoftonline.com/<tenant>/v2.0` |
| `AZURE_CLIENT_ID` | Application (client) ID de la app | `201f514e-1208-4763-8338-885d2b35b6a7` |
| `AZURE_AD_AUDIENCE` | Audience aceptado, lista separada por comas | `api://<clientId>,<clientId>` |
| `CORS_ALLOWED_ORIGINS` | Orígenes permitidos del frontend (coma para varios) | `http://localhost:5173` |
| `SESSION_COOKIE_SECURE` | Cookie `Secure` (usar `true` detrás de HTTPS) | `false` |

Frontend (`frontend/.env`; hay un `.env.example` para copiar). Vite solo lee `.env` desde `frontend/`, por eso el `.env` de la raíz no lo consume nada:

| Variable | Descripción | Default |
|---|---|---|
| `VITE_ENTRA_TENANT_ID` | Tenant de Entra ID | `6ee124ad-b988-4f3b-80f7-4c04da218a10` |
| `VITE_ENTRA_CLIENT_ID` | Client ID de la app | `201f514e-1208-4763-8338-885d2b35b6a7` |
| `VITE_API_SCOPE` | Scope del access token que se envía al backend | `api://<clientId>/.default` |
| `VITE_REDIRECT_URI` | Redirect URI registrado para la SPA | `http://localhost:5173` |

No se necesita client secret ni certificado: el backend solo valida tokens emitidos por Entra ID.

### Notas de comportamiento

- La consola H2 (`spring.h2.console.enabled=true`) ya no arranca en Spring Boot 4: ese soporte vive en el módulo `spring-boot-h2console`, que no está en el proyecto. La regla `permitAll` de `/h2-console/**` ya está en `SecurityConfig`; si se agrega el módulo hay que permitir además `X-Frame-Options: SAMEORIGIN` para que los frames de la consola se rendericen.
- Sin token, las rutas inexistentes devuelven 401 en lugar de 404: el dispatch a `/error` también exige autenticación.
- En producción: `SESSION_COOKIE_SECURE=true`, HTTPS y `CORS_ALLOWED_ORIGINS` con el dominio real del frontend.

## Requisitos previos

- Docker y Docker Compose
- Java 17 (para desarrollo local sin Docker)
- Maven
- Node.js 20+ (para el frontend)

## Instalación y Ejecución

### Con Docker Compose (recomendado)

Levanta toda la infraestructura (RabbitMQ, cluster Kafka, inicializador de topics y kafka-ui):

```bash
docker-compose up -d
```

- **RabbitMQ Management**: `http://localhost:15672` (usuario: `guest`, contraseña: `guest`)
- **Kafka UI**: `http://localhost:8081`
- **Topics Kafka**: `pedidos`, `pedidos-procesados` y `pedidos-dlq` (se crean al iniciar el cluster)
- **Microservicio Kafka**: Puerto 8082 (configurado en `kafka/application.properties`)
- **Microservicio RabbitMQ**: Puerto 8080 (configurado en `rabbitmq/application.properties`)
- **Frontend**: Puerto configurado en `frontend/package.json`

### Configuración inicial

El script `setup.sh` configura automáticamente la topología de RabbitMQ:

1. Verifica la conexión a RabbitMQ
2. Verifica que la cola principal exista
3. Crea el Dead Letter Exchange y Queue
4. Vincula la DLQ al DLX
5. Crea la política de dead-letter para la cola `pedidos.cola`
6. También inicializa los topics de Kafka (`pedidos`, `pedidos-procesados`, `pedidos-dlq`) si `kafka-topics.sh` está disponible localmente

Ejecuta el script después de levantar los contenedores:

```bash
bash setup.sh
```

### Desarrollo local

```bash
# Microservicio Kafka
cd kafka
./mvnw spring-boot:run

# Microservicio RabbitMQ
cd rabbitmq
./mvnw spring-boot:run

# Frontend
cd frontend
npm install
npm run dev
```

## Configuración

Ambos módulos Java utilizan archivos `application.properties` (no .yml):

- **kafka/application.properties**: Configuración de Kafka Streams, producers, consumers, topics, H2, seguridad
- **rabbitmq/application.properties**: Configuración de RabbitMQ, host/puerto, modo acknowledgment, reintentos, DLQ

Los valores por defecto coinciden con la configuración de Docker Compose (localhost/guest para RabbitMQ, brokers 9092/9094/9096 para Kafka).

## Flujo de mensajes

1. **Acceso al sistema**: El usuario inicia sesión con Microsoft Entra ID (OpenID Connect) y el access token JWT se almacena en `localStorage`

2. **Elección de microservicio**: El frontend ofrece dos rutas paralelas:
   - **Página "Pedidos"**: Envía los pedidos al microservicio RabbitMQ (puerto 8080)
   - **Página "Kafka Demo"**: Envía los pedidos al microservicio Kafka (puerto 8082)
   - El usuario elige qué arquitectura utilizar para cada pedido

3. **Ingreso de pedido**: En ambas páginas se muestra un formulario con:
   - Campo "Cliente" (obligatorio)
   - Campo "Producto" (obligatorio)  
   - Campo "Cantidad" (opcional, por defecto 1)
   - Estado interno: `PENDIENTE`

4. **Envío al microservicio seleccionado**:
   - **RabbitMQ**: POST a `http://localhost:8080/api/v1/pedidos` → cola `pedidos.cola`
   - **Kafka**: POST a `http://localhost:8082/api/v2/pedidos` → topic `pedidos`
   - Los datos incluyen: cliente, producto, cantidad, estado

5. **Procesamiento en el backend**:
   - Cada microservicio consume de su respectiva fuente (RabbitMQ o Kafka)
   - Los consumidores procesan los pedidos y actualizan el estado
   - Si falla después de 3 reintentos (RabbitMQ) o se agotan los retries (Kafka), la política de dead-letter mueve el mensaje a `pedidos.dlq`
   - Los pedidos procesados exitosamente se publican en el topic Kafka `pedidos-procesados` (solo el microservicio Kafka)

6. **Visualización**: El usuario actualiza la lista y ve los pedidos con su estado actual en la página correspondiente

### Gestión de Topics Kafka (API REST)

El microservicio Kafka expone endpoints REST para crear, modificar y eliminar topics dinámicamente:

| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/api/v2/topicos` | Listar todos los topics existentes |
| `POST` | `/api/v2/topicos` | Crear un nuevo topic |
| `DELETE` | `/api/v2/topicos/{nombre}` | Eliminar un topic |
| `PUT` | `/api/v2/topicos/{nombre}` | Modificar configuración de un topic |

**Parámetros de creación (POST):**
- `nombre` (required): Nombre del topic a crear
- `replicas` (optional, default: 3): Factor de replicación
- `minInSyncReplicas` (optional, default: 2): Réplicas en sincronía mínima

**Ejemplo - Crear topic:**
```bash
curl -X POST "http://localhost:8082/api/v2/topicos?nombre=pedidos-nuevos&replicas=3&minInSyncReplicas=2"
```

**Ejemplo - Eliminar topic:**
```bash
curl -X DELETE "http://localhost:8082/api/v2/topicos/pedidos-nuevos"
```

**Desde el frontend**: La página "Kafka Demo" incluye una sección de gestión de topics donde se pueden crear nuevos topics y eliminar los existentes, conectándose directamente a estos endpoints API.

### Variables de entorno adicionales para topics

| Variable | Descripción | Default |
|---|---|---|
| `KAFKA_TOPIC_REPLICAS` | Factor de replicación por defecto para nuevos topics | `3` |
| `KAFKA_MIN_INSYNC_REPLICAS` | Réplicas mínimas en sincronía | `2` |

Estos valores también se pueden pasar como parámetros en las llamadas API REST.