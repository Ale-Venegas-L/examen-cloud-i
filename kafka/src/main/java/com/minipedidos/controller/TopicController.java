package com.minipedidos.controller;

import org.apache.kafka.clients.admin.AdminClient;
import org.apache.kafka.clients.admin.AlterConfigOp;
import org.apache.kafka.clients.admin.ConfigEntry;
import org.apache.kafka.clients.admin.NewTopic;
import org.apache.kafka.common.KafkaFuture;
import org.apache.kafka.common.config.ConfigResource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.kafka.core.KafkaAdmin;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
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

        if (nombre.isBlank() || replicas < 1 || replicas > Short.MAX_VALUE
                || minInSyncReplicas < 1 || minInSyncReplicas > replicas) {
            return ResponseEntity.badRequest().body(Map.of(
                    "mensaje", "El nombre debe estar definido y minInSyncReplicas debe estar entre 1 y replicas."));
        }

        Map<String, String> configs = Map.of(
                "retention.ms", "-1",
                "cleanup.policy", "delete",
                "min.insync.replicas", String.valueOf(minInSyncReplicas));
        NewTopic newTopic = new NewTopic(nombre, 1, (short) replicas).configs(configs);
        try (AdminClient adminClient = crearAdminClient()) {
            esperarKafka(adminClient.createTopics(List.of(newTopic)).all(),
                    "No se pudo crear el topic " + nombre);
        }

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
        try (AdminClient adminClient = crearAdminClient()) {
            esperarKafka(adminClient.deleteTopics(List.of(nombre)).all(),
                    "No se pudo eliminar el topic " + nombre);
        }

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

        if (replicas != null) {
            return ResponseEntity.badRequest().body(Map.of(
                    "mensaje", "Kafka no permite cambiar el factor de réplicas mediante una actualización de configuración."));
        }

        List<AlterConfigOp> cambios = new ArrayList<>();
        if (retentionMs != null) {
            if (retentionMs < -1) {
                return ResponseEntity.badRequest().body(Map.of(
                        "mensaje", "retentionMs debe ser -1 o un valor no negativo."));
            }
            cambios.add(new AlterConfigOp(
                    new ConfigEntry("retention.ms", String.valueOf(retentionMs)),
                    AlterConfigOp.OpType.SET));
        }
        if (cleanupPolicy != null) {
            if (!List.of("delete", "compact", "compact,delete").contains(cleanupPolicy)) {
                return ResponseEntity.badRequest().body(Map.of(
                        "mensaje", "cleanupPolicy debe ser delete, compact o compact,delete."));
            }
            cambios.add(new AlterConfigOp(
                    new ConfigEntry("cleanup.policy", cleanupPolicy),
                    AlterConfigOp.OpType.SET));
        }
        if (minInSyncReplicas != null) {
            if (minInSyncReplicas < 1) {
                return ResponseEntity.badRequest().body(Map.of(
                        "mensaje", "minInSyncReplicas debe ser mayor que cero."));
            }
            cambios.add(new AlterConfigOp(
                    new ConfigEntry("min.insync.replicas", String.valueOf(minInSyncReplicas)),
                    AlterConfigOp.OpType.SET));
        }
        if (cambios.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "mensaje", "Indica al menos una configuración para actualizar."));
        }

        ConfigResource recurso = new ConfigResource(ConfigResource.Type.TOPIC, nombre);
        try (AdminClient adminClient = crearAdminClient()) {
            esperarKafka(adminClient.incrementalAlterConfigs(Map.of(recurso, cambios)).all(),
                    "No se pudo actualizar la configuración del topic " + nombre);
        }

        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("mensaje", "Topic actualizado exitosamente: " + nombre);
        respuesta.put("topic", nombre);

        return ResponseEntity.ok(respuesta);
    }

    private AdminClient crearAdminClient() {
        return AdminClient.create(kafkaAdmin.getConfigurationProperties());
    }

    private <T> T esperarKafka(KafkaFuture<T> resultado, String mensaje) {
        try {
            return resultado.get(10, TimeUnit.SECONDS);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Se interrumpió la operación de Kafka", exception);
        } catch (ExecutionException | TimeoutException exception) {
            throw new IllegalStateException(mensaje, exception);
        }
    }
}