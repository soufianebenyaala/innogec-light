create table account (
    id            char(36)     primary key,
    role          varchar(20)  not null check (role in ('CUSTOMER', 'ADMIN')),
    email         varchar(254) collate utf8mb4_0900_as_cs not null unique,
    -- Vide pour un compte créé avec Google.
    password_hash varchar(100),
    google_id     varchar(255) unique,
    full_name     varchar(160) not null,
    organization  varchar(160) not null default '',
    contact_email varchar(254) not null,
    phone         varchar(40)  not null default '',
    address       varchar(300) not null default '',
    country       varchar(100) not null default '',
    created_at    datetime(6)  not null
);

-- Seule l'empreinte du jeton est gardée. « family » relie les jetons successifs d'une même connexion.
create table refresh_token (
    token_hash char(64)    primary key,
    family     char(36)    not null,
    account_id char(36)    not null,
    expires_at datetime(6) not null,
    used_at    datetime(6),
    index (family),
    foreign key (account_id) references account (id)
);

-- Dernier numéro attribué à une demande. Une seule ligne.
create table request_counter (
    last_number bigint not null
);
insert into request_counter values (0);

create table subscription_request (
    id                    char(36)       primary key,
    reference             varchar(30)    not null unique,
    customer_id           char(36)       not null,
    status                varchar(40)    not null,
    payment_status        varchar(40)    not null,
    -- Statuts à retrouver après une demande d'informations.
    resume_status         varchar(40),
    resume_payment_status varchar(40),
    plan_id               varchar(40)    not null,
    trials                int            not null check (trials > 0),
    users                 int            not null check (users > 0),
    form                  json           not null,
    consent_at            datetime(6)    not null,
    amount                numeric(11, 2) check (amount > 0),
    instructions          varchar(4200)  not null default '',
    payment_requested_at  datetime(6),
    created_at            datetime(6)    not null,
    submitted_at          datetime(6),
    updated_at            datetime(6)    not null,
    foreign key (customer_id) references account (id)
);

create table document (
    id         char(36)     primary key,
    request_id char(36)     not null,
    type       varchar(40)  not null,
    status     varchar(40)  not null,
    name       varchar(255) not null,
    mime       varchar(100) not null,
    size       bigint       not null,
    sample     boolean      not null default false,
    at         datetime(6)  not null,
    foreign key (request_id) references subscription_request (id) on delete cascade
);

-- Le contenu est séparé pour ne pas être chargé avec les listes.
create table document_content (
    document_id char(36)   primary key,
    content     mediumblob not null,
    foreign key (document_id) references document (id) on delete cascade
);

create table payment_submission (
    id                 bigint         auto_increment primary key,
    request_id         char(36)       not null,
    document_id        char(36)       not null,
    at                 datetime(6)    not null,
    method             varchar(40)    not null,
    paid_on            date,
    transfer_reference varchar(60)    not null default '',
    account_holder     varchar(80)    not null default '',
    paid_amount        numeric(11, 2),
    comment            varchar(4200)  not null default '',
    rejection_reason   varchar(4200)  not null default '',
    foreign key (request_id) references subscription_request (id) on delete cascade,
    foreign key (document_id) references document (id)
);

create table timeline_event (
    id         bigint        auto_increment primary key,
    request_id char(36)      not null,
    action     varchar(40)   not null,
    actor      varchar(20)   not null,
    -- Personne qui a agi, à conserver pour savoir qui a validé un paiement.
    account_id char(36)      not null,
    at         datetime(6)   not null,
    message    varchar(4200) not null default '',
    status     varchar(40)   not null,
    foreign key (request_id) references subscription_request (id) on delete cascade,
    foreign key (account_id) references account (id)
);

create table request_comment (
    id         bigint        auto_increment primary key,
    request_id char(36)      not null,
    author     varchar(20)   not null,
    internal   boolean       not null default false,
    text       varchar(4200) not null,
    at         datetime(6)   not null,
    foreign key (request_id) references subscription_request (id) on delete cascade
);

create table notification (
    id          bigint        auto_increment primary key,
    customer_id char(36)      not null,
    request_id  char(36)      not null,
    title       varchar(200)  not null,
    message     varchar(4200) not null,
    at          datetime(6)   not null,
    is_read     boolean       not null default false,
    foreign key (customer_id) references account (id),
    foreign key (request_id) references subscription_request (id) on delete cascade
);

create table contact_message (
    id           bigint        auto_increment primary key,
    name         varchar(160)  not null,
    email        varchar(254)  not null,
    organization varchar(160)  not null default '',
    topic        varchar(80)   not null default '',
    message      varchar(4200) not null,
    at           datetime(6)   not null,
    handled      boolean       not null default false
);
