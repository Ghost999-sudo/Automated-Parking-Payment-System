package com.parking.common.persistence;

import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import org.springframework.orm.jpa.EntityManagerFactoryUtils;
import org.springframework.stereotype.Component;

@Component
public class EntityRefresher {

    private final EntityManagerFactory entityManagerFactory;

    public EntityRefresher(EntityManagerFactory entityManagerFactory) {
        this.entityManagerFactory = entityManagerFactory;
    }

    /**
     * Reloads database-managed timestamp columns after a write. MariaDB 10.4 does not
     * support the RETURNING clause that Hibernate 7 otherwise generates for such columns.
     */
    public void refresh(Object entity) {
        EntityManager entityManager =
                EntityManagerFactoryUtils.getTransactionalEntityManager(entityManagerFactory);
        if (entityManager != null && entityManager.contains(entity)) {
            entityManager.refresh(entity);
        }
    }
}
