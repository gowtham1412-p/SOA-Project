package com.starlight.gateway;

import org.junit.jupiter.api.Test;
import org.springframework.cloud.client.DefaultServiceInstance;
import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.client.loadbalancer.DefaultRequest;
import org.springframework.cloud.client.loadbalancer.Response;
import org.springframework.cloud.loadbalancer.core.RoundRobinLoadBalancer;
import org.springframework.cloud.loadbalancer.core.ServiceInstanceListSupplier;
import org.springframework.cloud.loadbalancer.support.SimpleObjectProvider;
import reactor.core.publisher.Flux;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class ClientSideLoadBalancerTest {

    @Test
    void roundRobinLoadBalancerAlternatesBetweenMultipleServiceInstances() {
        // Given two instances of ROOM-SERVICE running on different ports (8081 and 8084)
        ServiceInstance instance1 = new DefaultServiceInstance("room-service-8081", "ROOM-SERVICE", "localhost", 8081, false);
        ServiceInstance instance2 = new DefaultServiceInstance("room-service-8084", "ROOM-SERVICE", "localhost", 8084, false);

        ServiceInstanceListSupplier supplier = new ServiceInstanceListSupplier() {
            @Override
            public String getServiceId() {
                return "ROOM-SERVICE";
            }

            @Override
            public Flux<List<ServiceInstance>> get() {
                return Flux.just(List.of(instance1, instance2));
            }
        };

        RoundRobinLoadBalancer loadBalancer = new RoundRobinLoadBalancer(
                new SimpleObjectProvider<>(supplier),
                "ROOM-SERVICE"
        );

        // When request 1 arrives -> selects instance 1 (port 8081)
        Response<ServiceInstance> response1 = loadBalancer.choose(new DefaultRequest<>()).block();
        assertNotNull(response1);
        int port1 = response1.getServer().getPort();

        // When request 2 arrives -> selects instance 2 (port 8084)
        Response<ServiceInstance> response2 = loadBalancer.choose(new DefaultRequest<>()).block();
        assertNotNull(response2);
        int port2 = response2.getServer().getPort();

        // When request 3 arrives -> cycles back to instance 1 (port 8081)
        Response<ServiceInstance> response3 = loadBalancer.choose(new DefaultRequest<>()).block();
        assertNotNull(response3);
        int port3 = response3.getServer().getPort();

        // When request 4 arrives -> cycles back to instance 2 (port 8084)
        Response<ServiceInstance> response4 = loadBalancer.choose(new DefaultRequest<>()).block();
        assertNotNull(response4);
        int port4 = response4.getServer().getPort();

        // Verify that client-side load balancing alternates across both instances
        assertEquals(port1, port3, "Request 1 and 3 should target the same instance");
        assertEquals(port2, port4, "Request 2 and 4 should target the other instance");
        assertEquals(8081 + 8084, port1 + port2, "Both port 8081 and 8084 should be selected across alternating requests");
    }
}
