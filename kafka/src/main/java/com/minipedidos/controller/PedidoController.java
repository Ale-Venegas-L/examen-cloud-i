package com.minipedidos.controller;

import com.minipedidos.model.Pedido;
import com.minipedidos.producer.PedidoProducer;
import com.minipedidos.config.KafkaTopicConfig;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/v2/pedidos")
public class PedidoController {

    private final PedidoProducer pedidoProducer;

    public PedidoController(PedidoProducer pedidoProducer) {
        this.pedidoProducer = pedidoProducer;
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> crearPedido(@Valid @RequestBody Pedido pedido) {

        pedido.setPedidoId(System.currentTimeMillis() / 1000);
        pedido.setEstado("PENDIENTE");

        // Serializar el pedido a JSON usando el producer
        String payload = pedidoProducer.serializar(pedido);

        // Publicar el pedido a Kafka (clave = cliente, o si no viene, el ID)
        try {
            pedidoProducer.enviar(
                    pedido.getCliente(),
                    payload
            );
        } catch (Exception e) {
            return ResponseEntity.internalServerError()
                    .body(Map.of("mensaje", "Error al publicar el pedido", "error", e.getMessage()));
        }

        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("mensaje", "Pedido enviado a procesamiento con Kafka Streams");
        respuesta.put("pedidoId", pedido.getPedidoId());
        respuesta.put("estado", pedido.getEstado());
        respuesta.put("topic", KafkaTopicConfig.TOPICO_PEDIDOS);

        return ResponseEntity.accepted().body(respuesta);
    }
}