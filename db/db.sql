CREATE DATABASE mydb;
USE mydb;

-- =========================
-- USERS TABLE
-- =========================

CREATE TABLE USERS (
    USERID INT AUTO_INCREMENT PRIMARY KEY,
    USERNAME VARCHAR(30) NOT NULL UNIQUE,
    EMAIL VARCHAR(100) NOT NULL UNIQUE,
    PASSWORD VARCHAR(255) NOT NULL,
    PHONE VARCHAR(10) NOT NULL
);

-- =========================
-- EVENTS TABLE
-- =========================

CREATE TABLE EVENTS (
    EVENTID INT AUTO_INCREMENT PRIMARY KEY,
    EVENTNAME VARCHAR(100) NOT NULL,
    DESCRIPTION VARCHAR(500),
    PRICE INT NOT NULL,
    EVENTDATE DATE NOT NULL,
    EVENTIME TIME NOT NULL,
    TOTALSEATS INT NOT NULL,
    IMAGEURL VARCHAR(500)
);

-- =========================
-- BOOKINGS TABLE
-- =========================

CREATE TABLE BOOKINGS (
    BOOKINGID INT AUTO_INCREMENT PRIMARY KEY,
    USERID INT NOT NULL,
    EVENTID INT NOT NULL,
    BOOKEDSEAT VARCHAR(255) NOT NULL,
    TOTALSEAT INT NOT NULL,
    TOTALPRICE INT NOT NULL,
    BOOKINGDATE DATE NOT NULL,

    FOREIGN KEY (USERID)
        REFERENCES USERS(USERID)
        ON DELETE CASCADE,

    FOREIGN KEY (EVENTID)
        REFERENCES EVENTS(EVENTID)
        ON DELETE CASCADE
);

-- =========================
-- SAMPLE MOVIES
-- =========================

INSERT INTO EVENTS
(EVENTNAME, DESCRIPTION, PRICE, EVENTDATE, EVENTIME, TOTALSEATS, IMAGEURL)
VALUES

('Interstellar',
 'Sci-Fi Adventure',
 250,
 '2026-06-10',
 '18:00:00',
 100,
 '/posters/interstellar.jpg'),

('Inception',
 'Mind-Bending Thriller',
 220,
 '2026-06-11',
 '19:00:00',
 100,
 '/posters/inception.jpg'),

('The Dark Knight',
 'Action Crime Drama',
 240,
 '2026-06-12',
 '20:00:00',
 100,
 '/posters/darkknight.jpg'),

('Oppenheimer',
 'Historical Drama',
 280,
 '2026-06-13',
 '18:30:00',
 100,
 '/posters/oppenheimer.jpg'),

('Dune Part Two',
 'Epic Sci-Fi Adventure',
 300,
 '2026-06-14',
 '21:00:00',
 100,
 '/posters/dune2.jpg'),

('Avengers Endgame',
 'Superhero Action',
 260,
 '2026-06-15',
 '17:30:00',
 100,
 '/posters/endgame.jpg');




	
use mydb;
select * from users;
truncate users;
ALTER TABLE USERS
ADD CONSTRAINT username UNIQUE(USERNAME);
ALTER TABLE USERS
ADD CONSTRAINT email UNIQUE(EMAIL);
 SELECT BOOKEDSEAT FROM BOOKINGS WHERE EVENTID =1;