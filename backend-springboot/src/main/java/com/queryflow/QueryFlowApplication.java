package com.queryflow;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class QueryFlowApplication {
    public static void main(String[] args) {
        SpringApplication.run(QueryFlowApplication.class, args);
    }
}
