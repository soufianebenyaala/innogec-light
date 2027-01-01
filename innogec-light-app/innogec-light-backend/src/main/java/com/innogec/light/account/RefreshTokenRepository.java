package com.innogec.light.account;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface RefreshTokenRepository extends JpaRepository<RefreshToken, String> {

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select token from RefreshToken token where token.tokenHash = :tokenHash")
	Optional<RefreshToken> lockByHash(String tokenHash);

	@Modifying
	@Query("delete from RefreshToken where family = :family")
	void deleteFamily(UUID family);

	@Modifying
	@Query("delete from RefreshToken where account.id = :accountId")
	void deleteAllOf(UUID accountId);

	@Modifying
	@Query("delete from RefreshToken where account.id = :accountId and expiresAt < :now")
	void deleteExpired(UUID accountId, Instant now);
}
