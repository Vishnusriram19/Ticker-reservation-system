-- 1. Required SQL changes to support movie posters
ALTER TABLE EVENTS
ADD IMAGEURL VARCHAR(500);

-- 2. Sample movie INSERT statements
-- Clear existing events first to replace them with movie screenings
TRUNCATE TABLE EVENTS;

INSERT INTO EVENTS (EVENTNAME, DESCRIPTION, PRICE, EVENTDATE, EVENTTIME, TOTALSEATS, IMAGEURL) VALUES
('Interstellar', 'Sci-Fi / Adventure. A team of explorers travel through a wormhole in search of a new home.', 250, '2026-06-10', '18:00:00', 50, '/posters/interstellar.jpg'),
('Inception', 'Sci-Fi / Action. A thief who steals corporate secrets through dream-sharing technology.', 200, '2026-06-11', '20:30:00', 50, '/posters/inception.jpg'),
('The Dark Knight', 'Action / Crime. Batman faces the Joker, a mastermind of chaos and anarchy in Gotham.', 220, '2026-06-12', '21:00:00', 50, '/posters/dark_knight.jpg'),
('Oppenheimer', 'Biography / Drama. The story of J. Robert Oppenheimer and his role in the Manhattan Project.', 300, '2026-06-13', '14:00:00', 50, '/posters/oppenheimer.jpg'),
('Dune', 'Sci-Fi / Adventure. Paul Atreides travels to the most dangerous planet in the universe.', 250, '2026-06-14', '17:00:00', 50, '/posters/dune.jpg'),
('Avengers: Endgame', 'Action / Sci-Fi. The Avengers assemble to reverse Thanos\' actions and restore balance.', 280, '2026-06-15', '19:00:00', 50, '/posters/avengers.jpg');
