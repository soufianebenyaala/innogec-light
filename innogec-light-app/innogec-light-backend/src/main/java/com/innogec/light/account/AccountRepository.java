package com.innogec.light.account;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AccountRepository extends JpaRepository<Account, UUID> {

	Optional<Account> findByEmail(String email);

	Optional<Account> findByGoogleId(String googleId);

	boolean existsByEmail(String email);
}
