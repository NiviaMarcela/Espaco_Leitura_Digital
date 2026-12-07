ALTER TABLE usuarios
    ADD COLUMN tentativas_login smallint NOT NULL DEFAULT 0 CHECK (tentativas_login BETWEEN 0 AND 5),
    ADD COLUMN bloqueado_login_em timestamptz,
    ADD CONSTRAINT usuarios_bloqueio_login_check CHECK (
        (bloqueado_login_em IS NULL AND tentativas_login < 5)
        OR (bloqueado_login_em IS NOT NULL AND tentativas_login = 5 AND ativo = false)
    );
