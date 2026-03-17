CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  bio TEXT DEFAULT '',
  level INTEGER DEFAULT 1,
  xp INTEGER DEFAULT 0,
  coins INTEGER DEFAULT 500,
  avatar_data JSONB DEFAULT '{}',
  is_admin BOOLEAN DEFAULT FALSE,
  banned BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS games (
  id SERIAL PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  description TEXT DEFAULT '',
  genre VARCHAR(50) DEFAULT 'Aventure',
  author_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  scene_data JSONB DEFAULT '{"objects":[]}',
  script_data JSONB DEFAULT '{"script":""}',
  thumbnail VARCHAR(10) DEFAULT '🎮',
  is_published BOOLEAN DEFAULT TRUE,
  is_private BOOLEAN DEFAULT FALSE,
  rating DECIMAL(3,2) DEFAULT 5.0,
  likes INTEGER DEFAULT 0,
  play_count INTEGER DEFAULT 0,
  player_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS game_likes (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  game_id INTEGER REFERENCES games(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, game_id)
);

CREATE TABLE IF NOT EXISTS game_plays (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  game_id INTEGER REFERENCES games(id) ON DELETE CASCADE,
  played_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS friendships (
  id SERIAL PRIMARY KEY,
  requester_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  receiver_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(requester_id, receiver_id)
);

CREATE TABLE IF NOT EXISTS shop_items (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT DEFAULT '',
  category VARCHAR(50) NOT NULL,
  price INTEGER NOT NULL,
  emoji VARCHAR(10) DEFAULT '🎁',
  rarity VARCHAR(20) DEFAULT 'common',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_inventory (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  item_id INTEGER REFERENCES shop_items(id) ON DELETE CASCADE,
  purchased_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, item_id)
);

CREATE TABLE IF NOT EXISTS transactions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(30) NOT NULL,
  amount INTEGER NOT NULL,
  description TEXT DEFAULT '',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reports (
  id SERIAL PRIMARY KEY,
  reporter_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  target_type VARCHAR(20) NOT NULL,
  target_id INTEGER NOT NULL,
  reason TEXT NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT NOW()
);

INSERT INTO shop_items (name, description, category, price, emoji, rarity) VALUES
  ('Chapeau de Magicien', 'Un chapeau mystérieux', 'hat', 250, '🎩', 'rare'),
  ('Couronne Royale', 'Pour les vrais rois', 'hat', 1500, '👑', 'legendary'),
  ('Casque de Chevalier', 'Protège de tout', 'hat', 600, '⛑️', 'epic'),
  ('Casquette Cool', 'Style urbain', 'hat', 150, '🧢', 'common'),
  ('T-shirt BlockVerse', 'Montre ton soutien', 'shirt', 200, '👕', 'common'),
  ('Veste de Ninja', 'Discret et stylé', 'shirt', 800, '🥷', 'epic'),
  ('Costume d''Astronaute', 'Pour explorer l''espace', 'shirt', 1200, '👨‍🚀', 'legendary'),
  ('Armure Dorée', 'Brillante et imposante', 'shirt', 2000, '⚜️', 'legendary'),
  ('Lunettes Vintage', 'Classes et intemporelles', 'accessory', 180, '👓', 'common'),
  ('Lunettes de Soleil', 'Pour les jours ensoleillés', 'accessory', 220, '🕶️', 'common'),
  ('Ailes d''Ange', 'Flotte dans les airs', 'accessory', 900, '😇', 'epic'),
  ('Aura Magique', 'Brille dans le noir', 'accessory', 3000, '✨', 'legendary'),
  ('Pack Starter', 'Tout ce qu''il te faut', 'special', 500, '🎁', 'rare'),
  ('VIP Pass', 'Accès exclusif', 'special', 5000, '💎', 'legendary')
ON CONFLICT DO NOTHING;
