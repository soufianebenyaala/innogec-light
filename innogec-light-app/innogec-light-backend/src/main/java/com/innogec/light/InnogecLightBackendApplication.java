package com.innogec.light;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class InnogecLightBackendApplication {

	public static void main(String[] args) {
		SpringApplication.run(InnogecLightBackendApplication.class, args);
	}
}
