package com.minipedidos.config;

import org.apache.kafka.streams.StreamsBuilder;
import org.apache.kafka.streams.Topology;
import org.apache.kafka.streams.kstream.KStream;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class StreamsConfig {

    @Bean
    public Topology topology(StreamsBuilder streamsBuilder) {
        // Definimos una topología que lee del topic "pedidos" y enruta
        // mensajes exitosos a "pedidos-procesados" y errores a "pedidos-dlq"

        KStream<String, String> pedidos = streamsBuilder.stream("pedidos");

        // Filtrar mensajes con error (cliente ERROR o TEMPORAL) → ir a DLQ
        KStream<String, String> mensajesConError = pedidos.filter(
                (key, value) -> value.contains("\"cliente\":\"ERROR\"") ||
                        value.contains("\"cliente\":\"TEMPORAL\"")
        );

        // El resto de mensajes → pedidos-procesados
        pedidos.filter(
                (key, value) -> !value.contains("\"cliente\":\"ERROR\"") &&
                        !value.contains("\"cliente\":\"TEMPORAL\"")
        ).to("pedidos-procesados");

        // Mensajes con error → pedidos-dlq
        mensajesConError.to("pedidos-dlq");

        return streamsBuilder.build();
    }
}