--
-- PostgreSQL database dump
--

\restrict schema

-- Dumped from database version 19.0 (Debian 19.0-2.pgdg13+1)
-- Dumped by pg_dump version 19.0 (Debian 19.0-2.pgdg13+1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: app; Type: SCHEMA; Schema: -; Owner: mimimi_owner
--

CREATE SCHEMA app;


ALTER SCHEMA app OWNER TO mimimi_owner;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: creations; Type: TABLE; Schema: app; Owner: mimimi_owner
--

CREATE TABLE app.creations (
    id text NOT NULL,
    text text NOT NULL,
    language text NOT NULL,
    voice text NOT NULL,
    audio_key text NOT NULL,
    duration_ms integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT creations_audio_key_check CHECK ((audio_key ~ '^[0-9a-f]{64}$'::text)),
    CONSTRAINT creations_duration_ms_check CHECK ((duration_ms > 0)),
    CONSTRAINT creations_id_check CHECK ((id ~ '^[1-9A-HJ-NP-Za-km-z]{11}$'::text)),
    CONSTRAINT creations_language_check CHECK ((language = ANY (ARRAY['es'::text, 'en'::text]))),
    CONSTRAINT creations_text_check CHECK (((char_length(text) >= 1) AND (char_length(text) <= 280))),
    CONSTRAINT creations_voice_check CHECK (((char_length(voice) >= 1) AND (char_length(voice) <= 40)))
);


ALTER TABLE app.creations OWNER TO mimimi_owner;

--
-- Name: schema_migrations; Type: TABLE; Schema: public; Owner: mimimi_owner
--

CREATE TABLE public.schema_migrations (
    version character varying NOT NULL
);


ALTER TABLE public.schema_migrations OWNER TO mimimi_owner;

--
-- Name: creations creations_pkey; Type: CONSTRAINT; Schema: app; Owner: mimimi_owner
--

ALTER TABLE ONLY app.creations
    ADD CONSTRAINT creations_pkey PRIMARY KEY (id);


--
-- Name: schema_migrations schema_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: mimimi_owner
--

ALTER TABLE ONLY public.schema_migrations
    ADD CONSTRAINT schema_migrations_pkey PRIMARY KEY (version);


--
-- Name: creations_audio_key; Type: INDEX; Schema: app; Owner: mimimi_owner
--

CREATE INDEX creations_audio_key ON app.creations USING btree (audio_key);


--
-- Name: SCHEMA app; Type: ACL; Schema: -; Owner: mimimi_owner
--

GRANT USAGE ON SCHEMA app TO mimimi_app;


--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: pg_database_owner
--

REVOKE USAGE ON SCHEMA public FROM PUBLIC;


--
-- Name: TABLE creations; Type: ACL; Schema: app; Owner: mimimi_owner
--

GRANT SELECT,INSERT ON TABLE app.creations TO mimimi_app;


--
-- Name: DEFAULT PRIVILEGES FOR TYPES; Type: DEFAULT ACL; Schema: -; Owner: mimimi_owner
--

ALTER DEFAULT PRIVILEGES FOR ROLE mimimi_owner REVOKE ALL ON TYPES FROM PUBLIC;


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: -; Owner: mimimi_owner
--

ALTER DEFAULT PRIVILEGES FOR ROLE mimimi_owner REVOKE ALL ON FUNCTIONS FROM PUBLIC;


--
-- PostgreSQL database dump complete
--

\unrestrict schema

