package com.innogec.light.notification;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface NotificationRepository extends JpaRepository<Notification, Long> {

	@Query("select notification from Notification notification join fetch notification.request where notification.customer.id = :customerId order by notification.at desc, notification.id desc")
	List<Notification> findByCustomer(UUID customerId);

	/** id null : toutes les notifications du client. */
	@Modifying
	@Query("update Notification set read = true where customer.id = :customerId and (:id is null or id = :id)")
	void markRead(UUID customerId, Long id);
}
