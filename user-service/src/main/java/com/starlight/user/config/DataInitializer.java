package com.starlight.user.config;

import com.starlight.user.entity.User;
import com.starlight.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;

    public DataInitializer(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() == 0) {
            log.info("Seeding initial demo users into starlight_user_db...");

            User admin = new User();
            admin.setName("System Administrator");
            admin.setEmail("admin@starlight.com");
            admin.setPassword("admin123");
            admin.setRole("ADMIN");
            userRepository.save(admin);

            User guest = new User();
            guest.setName("Demo Guest");
            guest.setEmail("guest@starlight.com");
            guest.setPassword("guest123");
            guest.setRole("USER");
            userRepository.save(guest);

            log.info("Demo users seeded successfully: admin@starlight.com / admin123 and guest@starlight.com / guest123");
        }
    }
}
