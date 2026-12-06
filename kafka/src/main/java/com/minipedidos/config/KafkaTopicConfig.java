package com.minipedidos.config;

public class KafkaTopicConfig {
    // Topic donde los pedidos llegan al microservicio y al stream
    public static final String TOPICO_PEDIDOS = "pedidos";
    // Topic donde Kafka Streams publica los pedidos procesados/enriquecidos
    public static final String TOPICO_PEDIDOS_PROCESADOS = "pedidos-procesados";
    // Topic Dead Letter Queue para mensajes fallidos
    public static final String TOPICO_PEDIDOS_DLQ = "pedidos-dlq";
}