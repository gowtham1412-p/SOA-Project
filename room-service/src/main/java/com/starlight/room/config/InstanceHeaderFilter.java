package com.starlight.room.config;

import java.io.IOException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class InstanceHeaderFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(InstanceHeaderFilter.class);

    @Value("${server.port:8081}")
    private String serverPort;

    @Value("${spring.application.name:room-service}")
    private String applicationName;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String instanceId = applicationName + ":" + serverPort;
        response.setHeader("X-Served-By", instanceId);
        response.setHeader("X-Instance-Port", serverPort);
        response.setHeader("X-Instance-Id", instanceId);

        log.info("[{}] Handling {} {}", instanceId, request.getMethod(), request.getRequestURI());

        filterChain.doFilter(request, response);
    }
}
