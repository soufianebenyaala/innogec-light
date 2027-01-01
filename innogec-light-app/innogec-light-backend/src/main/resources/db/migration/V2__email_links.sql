-- Vide tant que la personne n'a pas prouvé que l'adresse est la sienne. Les comptes déjà créés sont gardés tels quels.
alter table account add email_verified_at datetime(6);
update account set email_verified_at = created_at;

-- Liens envoyés par e-mail. Seule l'empreinte est gardée, comme pour refresh_token.
create table email_link (
    token_hash char(64)    primary key,
    account_id char(36)    not null,
    purpose    varchar(20) not null,
    created_at datetime(6) not null,
    expires_at datetime(6) not null,
    foreign key (account_id) references account (id)
);

-- Vrai si le client a envoyé sa demande avant de confirmer son e-mail : elle part à la confirmation.
alter table subscription_request add submit_on_verification boolean not null default false;
