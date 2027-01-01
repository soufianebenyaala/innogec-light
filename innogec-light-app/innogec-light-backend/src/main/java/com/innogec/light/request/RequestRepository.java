package com.innogec.light.request;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface RequestRepository extends JpaRepository<SubscriptionRequest, UUID> {

	Optional<SubscriptionRequest> findByReference(String reference);

	/** À utiliser avant toute modification : deux décisions simultanées passent l'une après l'autre. */
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select request from SubscriptionRequest request where request.reference = :reference")
	Optional<SubscriptionRequest> lockByReference(String reference);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select request from SubscriptionRequest request where request.customer.id = :customerId and request.submitOnVerification = true order by request.createdAt")
	List<SubscriptionRequest> lockAwaitingEmail(UUID customerId);

	List<SubscriptionRequest> findByCustomerIdOrderByUpdatedAtDesc(UUID customerId);

	List<SubscriptionRequest> findByStatusNotOrderByUpdatedAtDesc(RequestStatus status);

	@Query("select event from TimelineEvent event join fetch event.request where event.request.status <> RequestStatus.DRAFT order by event.at desc, event.id desc")
	List<TimelineEvent> findRecentEvents(Limit limit);

	/** À suivre de {@link #lastNumber()} dans la même transaction. La ligne reste verrouillée jusqu'à la fin. */
	@Modifying
	@Query(value = "update request_counter set last_number = last_number + 1", nativeQuery = true)
	void incrementNumber();

	@Query(value = "select last_number from request_counter", nativeQuery = true)
	long lastNumber();
}
