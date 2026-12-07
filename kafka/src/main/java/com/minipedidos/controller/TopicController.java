package com.minipedidos.controller;

import org.apache.kafka.clients.admin.AdminClient;
import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.kafka.core.KafkaAdmin;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

@RestController
@RequestMapping("/api/v2/topicos")
public class TopicController {

    @Autowired
    private KafkaAdmin kafkaAdmin;

    // Obtener lista de todos los topics
    @GetMapping
    public ResponseEntity<List<String>> listarTopicos() {
        try (AdminClient adminClient = AdminClient.create(kafkaAdmin.getConfigurationProperties())) {
            List<String> topics = adminClient.listTopics()
                    .names()
                    .get(10, TimeUnit.SECONDS)
                    .stream()
                    .sorted()
                    .toList();
            return ResponseEntity.ok(topics);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Se interrumpió la consulta de topics de Kafka", exception);
        } catch (ExecutionException | TimeoutException exception) {
            throw new IllegalStateException("No se pudieron consultar los topics de Kafka", exception);
        }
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

    // Actualizar configuración de un topic existente
    @PutMapping("/{nombre}")
    public ResponseEntity<Map<String, Object>> actualizarTopic(
            @PathVariable String nombre,
            @RequestParam(required = false) Integer replicas,
            @RequestParam(required = false) Integer minInSyncReplicas,
            @RequestParam(required = false) Long retentionMs,
            @RequestParam(required = false) String cleanupPolicy) {

        // Obtener configuración actual del topic
        Map<String, Object> configs = new HashMap<>();
        
        if (retentionMs != null) {
            configs.put("retention.ms", retentionMs);
        }
        if (cleanupPolicy != null) {
            configs.put("cleanup.policy", cleanupPolicy);
        }
        if (replicas != null) {
            // Usar createOrModifyTopics para actualizar replicas
            NewTopic newTopic = new NewTopic(nombre, 1, replicas.shortValue());
            kafkaAdmin.createOrModifyTopics(newTopic);
        }
        if (minInSyncReplicas != null) {
            configs.put("min.insync.replicas", minInSyncReplicas);
        }

        // Aplicar configuraciones actualizadas
        if (!configs.isEmpty()) {
            kafkaAdmin.alterNewTopicConfigs(configs);
        }

        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("mensaje", "Topic actualizado exitosamente: " + nombre);
        respuesta.put("topic", nombre);

        return ResponseEntity.ok(respuesta);
    }
}