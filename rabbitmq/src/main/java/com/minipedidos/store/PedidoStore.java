package com.minipedidos.store;

import com.minipedidos.model.Pedido;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

@Component
public class PedidoStore {

    // Los pedidos se guardan en memoria para poder exponerlos por GET /api/v1/pedidos
    private final List<Pedido> pedidos = new CopyOnWriteArrayList<>();

    public void agregar(Pedido pedido) {
        pedidos.add(pedido);
    }

    public List<Pedido> todos() {
        return List.copyOf(pedidos);
    }

    public void actualizarEstado(Long pedidoId, String estado) {
        if (pedidoId == null) {
            return;
        }
        for (Pedido pedido : pedidos) {
            if (pedidoId.equals(pedido.getPedidoId())) {
                pedido.setEstado(estado);
            }
        }
    }
}
