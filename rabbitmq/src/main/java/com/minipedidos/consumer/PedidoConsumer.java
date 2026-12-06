package com.minipedidos.consumer;

import com.minipedidos.config.RabbitMQConfig;
import com.minipedidos.model.Pedido;
import com.minipedidos.store.PedidoStore;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
public class PedidoConsumer {

    private static final Logger logger = LoggerFactory.getLogger(PedidoConsumer.class);

    private static final int MAX_RETRIES = 3;

    private final PedidoStore pedidoStore;

    public PedidoConsumer(PedidoStore pedidoStore) {
        this.pedidoStore = pedidoStore;
    }

    @RabbitListener(
            queues = RabbitMQConfig.COLA_PEDIDOS
    )
    public void recibirPedido(Pedido pedido) {

        if (pedido == null) {
            logger.warn("Mensaje vacío recibido");
            return;
        }

        logger.info("Pedido recibido desde RabbitMQ - ID: {}", pedido.getPedidoId());
        logger.info("Cliente: {}", pedido.getCliente());

        // CASO 1: ERROR PERMANENTE
        // Rechazar inmediatamente, enviar a DLQ y registrar en log
        if ("ERROR".equalsIgnoreCase(pedido.getCliente())) {

            logger.error("ERROR PERMANENTE: pedido {} - enviando a DLQ", pedido.getPedidoId());

            pedidoStore.actualizarEstado(pedido.getPedidoId(), "RECHAZADO");

            // El mecanismo de default-requeue-rejected=false en application.properties
            // hará que el mensaje vaya a la DLQ en lugar de ser reenviado
            throw new RuntimeException("Error permanente - enviar a DLQ");
        }

        // CASO 2: ERROR TEMPORAL
        // Lanzar excepción para que el mecanismo de reintentos de Spring
        // la maneje (spring.rabbitmq.listener.retry.enabled=true).
        // Si falla los reintentos, el mensaje irá automáticamente a la DLQ
        // gracias a default-requeue-rejected=false.
        if ("TEMPORAL".equalsIgnoreCase(pedido.getCliente())) {

            logger.warn("ERROR TEMPORAL: pedido {} - lanzando excepcion para reintentos Spring", pedido.getPedidoId());

            throw new RuntimeException("Error temporal - Spring reintentara hasta " + MAX_RETRIES + " veces");
        }

        // CASO 3: PEDIDO NORMAL
        pedidoStore.actualizarEstado(pedido.getPedidoId(), "PROCESADO");
        logger.info("Estado: {}", pedido.getEstado());
        logger.info("Pedido procesado correctamente");
    }
}