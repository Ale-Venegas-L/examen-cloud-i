package com.minipedidos.controller;

import org.apache.kafka.clients.admin.NewTopic;
import org.apache.kafka.clients.admin.TopicDescription;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.kafka.core.KafkaAdmin;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.*;

@RestController
@RequestMapping("/api/v2/topicos")
public class TopicController {

    @Autowired
    private KafkaAdmin kafkaAdmin;

    // Obtener lista de todos los topics
    @GetMapping
    public ResponseEntity<List<String>> listarTopicos() {
        Map<String, TopicDescription> topics = kafkaAdmin.describeTopics();
        return ResponseEntity.ok(new ArrayList<>(topics.keySet()));
    }

    // Crear un nuevo topic con configuración personalizada
    @PostMapping
    public ResponseEntity<Map<String, Object>> crearTopic(
            @RequestParam String nombre,
            @RequestParam(defaultValue="3") int replicas,
            @RequestParam(defaultValue="2") int minInSyncReplicas) {

        // Usar configuraciones por defecto del KafkaAdmin
        Map<String, Object> newTopicConfigs = new HashMap<>();
        newTopicConfigs.put("retention.ms", -1L);
        newTopicConfigs.put("cleanup.policy", "delete");

        // El KafkaAdmin createOrModifyTopics usa los configs por defecto
        NewTopic newTopic = new NewTopic(nombre, 1, (short) replicas);
        kafkaAdmin.createOrModifyTopics(newTopic);

        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("mensaje", "Topic creado exitosamente: " + nombre);
        respuesta.put("topic", nombre);
        respuesta.put("replicas", replicas);
        respuesta.put("min.insync.replicas", minInSyncReplicas);

        return ResponseEntity.ok(respuesta);
    }

    // Eliminar un topic
    @DeleteMapping("/{nombre}")
    public ResponseEntity<Map<String, Object>> borrarTopic(@PathVariable String nombre) {
        kafkaAdmin.deleteTopics(nombre);

        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("mensaje", "Topic eliminado exitosamente: " + nombre);
        respuesta.put("topic", nombre);

        return ResponseEntity.ok(respuesta);
    }
}