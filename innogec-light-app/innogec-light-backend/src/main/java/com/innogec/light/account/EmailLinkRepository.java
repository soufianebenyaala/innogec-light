package com.innogec.light.account;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface EmailLinkRepository extends JpaRepository<EmailLink, String> {

	/** Verrouillé : deux clics simultanés n'utilisent pas le même lien. */
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select link from EmailLink link where link.tokenHash = :tokenHash")
	Optional<EmailLink> lockByHash(String tokenHash);

	@Query("select count(link) from EmailLink link where link.account.id = :accountId and link.purpose = :purpose and link.createdAt > :since")
	long countRecent(UUID accountId, EmailLink.Purpose purpose, Instant since);

	@Modifying
	@Query("delete from EmailLink where account.id = :accountId and purpose = :purpose")
	void deleteAll(UUID accountId, EmailLink.Purpose purpose);

	@Modifying
	@Query("delete from EmailLink where account.id = :accountId and expiresAt < :now")
	void deleteExpired(UUID accountId, Instant now);
}
