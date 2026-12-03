package com.moaz;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class ShelfStackApplication {

	public static void main(String[] args) {
		SpringApplication.run(ShelfStackApplication.class, args);
	}

}
