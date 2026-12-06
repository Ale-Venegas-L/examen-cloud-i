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
        // Definimos una topología mínima que lee del topic "pedidos"
        // y hace un procesamiento básico (passthrough) hacia "pedidos-procesados"
        KStream<String, String> pedidos = streamsBuilder.stream("pedidos");

        // Passthrough: simplemente reenvía los mensajes al otro topic
        pedidos.to("pedidos-procesados");

        return streamsBuilder.build();
    }
}