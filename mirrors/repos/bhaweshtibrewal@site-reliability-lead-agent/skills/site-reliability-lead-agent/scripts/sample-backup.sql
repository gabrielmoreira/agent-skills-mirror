--
-- PostgreSQL database dump
--


-- Dumped from database version 17.11 (Homebrew)
-- Dumped by pg_dump version 17.11 (Homebrew)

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
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA public;


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS 'standard public schema';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: customers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customers (
    id integer NOT NULL,
    name text,
    created_at timestamp with time zone
);


--
-- Name: orders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.orders (
    id integer NOT NULL,
    customer_id integer,
    note text,
    total numeric,
    created_at timestamp with time zone
);


--
-- Name: product_photos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_photos (
    id integer NOT NULL,
    file text
);


--
-- Data for Name: customers; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.customers (id, name, created_at) FROM stdin;
1	Test customer 1	2026-12-03 08:00:00+00
2	Test customer 2	2026-12-05 08:00:00+00
3	Test customer 3	2026-12-07 08:00:00+00
4	Test customer 4	2026-12-09 08:00:00+00
5	Test customer 5	2026-12-11 08:00:00+00
6	Test customer 6	2026-12-13 08:00:00+00
7	Test customer 7	2026-12-15 08:00:00+00
8	Test customer 8	2026-12-17 08:00:00+00
9	Test customer 9	2026-12-19 08:00:00+00
10	Test customer 10	2026-12-21 08:00:00+00
11	Test customer 11	2026-12-23 08:00:00+00
12	Test customer 12	2026-12-25 08:00:00+00
\.


--
-- Data for Name: orders; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.orders (id, customer_id, note, total, created_at) FROM stdin;
1	2	Leave it, "next door"	1234.50	2026-12-20 12:00:00+00
2	3	Leave it, "next door"	1234.50	2026-12-20 15:00:00+00
3	4	Leave it, "next door"	1234.50	2026-12-20 18:00:00+00
4	5	Leave it, "next door"	1234.50	2026-12-20 21:00:00+00
5	6	Leave it, "next door"	1234.50	2026-12-21 00:00:00+00
6	7	Leave it, "next door"	1234.50	2026-12-21 03:00:00+00
7	8	Leave it, "next door"	1234.50	2026-12-21 06:00:00+00
8	9	Leave it, "next door"	1234.50	2026-12-21 09:00:00+00
9	10	Leave it, "next door"	1234.50	2026-12-21 12:00:00+00
10	11	Leave it, "next door"	1234.50	2026-12-21 15:00:00+00
11	12	Leave it, "next door"	1234.50	2026-12-21 18:00:00+00
12	1	Leave it, "next door"	1234.50	2026-12-21 21:00:00+00
13	2	Leave it, "next door"	1234.50	2026-12-22 00:00:00+00
14	3	Leave it, "next door"	1234.50	2026-12-22 03:00:00+00
15	4	Leave it, "next door"	1234.50	2026-12-22 06:00:00+00
16	5	Leave it, "next door"	1234.50	2026-12-22 09:00:00+00
17	6	Leave it, "next door"	1234.50	2026-12-22 12:00:00+00
18	7	Leave it, "next door"	1234.50	2026-12-22 15:00:00+00
19	8	Leave it, "next door"	1234.50	2026-12-22 18:00:00+00
20	9	Leave it, "next door"	1234.50	2026-12-22 21:00:00+00
21	10	Leave it, "next door"	1234.50	2026-12-23 00:00:00+00
22	11	Leave it, "next door"	1234.50	2026-12-23 03:00:00+00
23	12	Leave it, "next door"	1234.50	2026-12-23 06:00:00+00
24	1	Leave it, "next door"	1234.50	2026-12-23 09:00:00+00
25	2	Leave it, "next door"	1234.50	2026-12-23 12:00:00+00
26	3	Leave it, "next door"	1234.50	2026-12-23 15:00:00+00
27	4	Leave it, "next door"	1234.50	2026-12-23 18:00:00+00
28	5	Leave it, "next door"	1234.50	2026-12-23 21:00:00+00
29	6	Leave it, "next door"	1234.50	2026-12-24 00:00:00+00
30	7	Leave it, "next door"	1234.50	2026-12-24 03:00:00+00
31	8	Leave it, "next door"	1234.50	2026-12-24 06:00:00+00
32	9	Leave it, "next door"	1234.50	2026-12-24 09:00:00+00
33	10	Leave it, "next door"	1234.50	2026-12-24 12:00:00+00
34	11	Leave it, "next door"	1234.50	2026-12-24 15:00:00+00
35	12	Leave it, "next door"	1234.50	2026-12-24 18:00:00+00
36	1	Leave it, "next door"	1234.50	2026-12-24 21:00:00+00
37	2	Leave it, "next door"	1234.50	2026-12-25 00:00:00+00
38	3	Leave it, "next door"	1234.50	2026-12-25 03:00:00+00
39	4	Leave it, "next door"	1234.50	2026-12-25 06:00:00+00
40	5	Leave it, "next door"	1234.50	2026-12-25 09:00:00+00
41	6	Leave it, "next door"	1234.50	2026-12-25 12:00:00+00
42	7	Leave it, "next door"	1234.50	2026-12-25 15:00:00+00
43	8	Leave it, "next door"	1234.50	2026-12-25 18:00:00+00
44	9	Leave it, "next door"	1234.50	2026-12-25 21:00:00+00
45	10	Leave it, "next door"	1234.50	2026-12-26 00:00:00+00
46	11	Leave it, "next door"	1234.50	2026-12-26 03:00:00+00
47	12	Leave it, "next door"	1234.50	2026-12-26 06:00:00+00
48	1	Leave it, "next door"	1234.50	2026-12-26 09:00:00+00
49	2	Leave it, "next door"	1234.50	2026-12-26 12:00:00+00
50	3	Leave it, "next door"	1234.50	2026-12-26 15:00:00+00
51	4	Leave it, "next door"	1234.50	2026-12-26 18:00:00+00
52	5	Leave it, "next door"	1234.50	2026-12-26 21:00:00+00
53	6	Leave it, "next door"	1234.50	2026-12-27 00:00:00+00
54	7	Leave it, "next door"	1234.50	2026-12-27 03:00:00+00
55	8	Leave it, "next door"	1234.50	2026-12-27 06:00:00+00
56	9	Leave it, "next door"	1234.50	2026-12-27 09:00:00+00
57	10	Leave it, "next door"	1234.50	2026-12-27 12:00:00+00
58	11	Leave it, "next door"	1234.50	2026-12-27 15:00:00+00
59	12	Leave it, "next door"	1234.50	2026-12-27 18:00:00+00
60	1	Leave it, "next door"	1234.50	2026-12-27 21:00:00+00
\.


--
-- Data for Name: product_photos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.product_photos (id, file) FROM stdin;
1	p1.jpg
2	p2.jpg
3	p3.jpg
4	p4.jpg
5	p5.jpg
6	p6.jpg
7	p7.jpg
8	p8.jpg
9	p9.jpg
\.


--
-- Name: customers customers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_pkey PRIMARY KEY (id);


--
-- Name: orders orders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_pkey PRIMARY KEY (id);


--
-- Name: product_photos product_photos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_photos
    ADD CONSTRAINT product_photos_pkey PRIMARY KEY (id);


--
-- Name: customers customers_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id);


--
-- Name: orders orders_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customers(id);


--
-- Name: customers; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

--
-- Name: TABLE customers; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT ON TABLE public.customers TO anon;


--
-- Name: TABLE orders; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT ON TABLE public.orders TO anon;


--
-- PostgreSQL database dump complete
--


