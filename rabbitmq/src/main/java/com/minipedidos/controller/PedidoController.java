package com.minipedidos.controller;

import com.minipedidos.model.Pedido;
import com.minipedidos.producer.PedidoProducer;
import com.minipedidos.store.PedidoStore;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

@RestController
@RequestMapping("/api/v1/pedidos")
public class PedidoController {
    private final PedidoProducer pedidoProducer;
    private final PedidoStore pedidoStore;

    public PedidoController(PedidoProducer pedidoProducer, PedidoStore pedidoStore) {
        this.pedidoProducer = pedidoProducer;
        this.pedidoStore = pedidoStore;
    }

    private final AtomicLong secuencia = new AtomicLong(1000);

    @GetMapping
    public ResponseEntity<List<Pedido>> listarPedidos() {
        return ResponseEntity.ok(pedidoStore.todos());
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> crearPedido(
            @Valid @RequestBody Pedido pedido) {

        pedido.setPedidoId(secuencia.incrementAndGet());
        pedido.setEstado("PENDIENTE");

        pedidoStore.agregar(pedido);
        pedidoProducer.enviarPedido(pedido);

        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("mensaje", "Pedido enviado a procesamiento");
        respuesta.put("pedidoId", pedido.getPedidoId());
        respuesta.put("estado", pedido.getEstado());

        return ResponseEntity.accepted().body(respuesta);
    }
}
