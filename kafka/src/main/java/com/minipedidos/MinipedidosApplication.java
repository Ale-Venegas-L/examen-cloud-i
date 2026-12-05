package com.minipedidos;

import org.apache.kafka.streams.StreamsConfig;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.kafka.annotation.EnableKafkaStreams;

import java.util.Map;
import java.util.Properties;

/**
 * Clase principal del microservicio.
 * - @SpringBootApplication: arranca Spring Boot.
 * - @EnableKafkaStreams: activa el contexto de Kafka Streams usando la
 *   topología definida en la clase StreamsConfig.
 */
@SpringBootApplication
@EnableKafkaStreams
public class MinipedidosApplication {

	public static void main(String[] args) {
		SpringApplication.run(MinipedidosApplication.class, args);
	}

	// Opcional: si necesitas customizar propiedades de Streams al arranque
	// Spring Boot ya lee spring.kafka.streams.properties del application.properties
}
