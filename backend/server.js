const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const multer = require('multer');

const db = require('./database');
const gemini = require('./gemini');

const app = express();
app.use(cors());
app.use(express.json());

// Setup static uploads directory
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}
app.use('/uploads', express.static(uploadsDir));

// Config Multer for raw room photos upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'photo-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// ----------------------------------------------------
// API ROUTES
// ----------------------------------------------------

// 1. Projects endpoints
app.post('/api/projects', async (req, res) => {
  const { name, croquis_image_data } = req.body;
  const id = 'proj_' + Math.floor(Math.random() * 100000);
  let croquis_image_url = null;

  if (croquis_image_data) {
    const base64Data = croquis_image_data.replace(/^data:image\/\w+;base64,/, "");
    const filename = `croquis-${id}.png`;
    const filepath = path.join(uploadsDir, filename);
    fs.writeFileSync(filepath, base64Data, 'base64');
    croquis_image_url = `/uploads/${filename}`;
  }

  try {
    await db.run(
      'INSERT INTO projects (id, name, croquis_image_url) VALUES (?, ?, ?)',
      [id, name, croquis_image_url]
    );
    res.status(201).json({ id, name, croquis_image_url });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/projects', async (req, res) => {
  try {
    const projects = await db.query('SELECT * FROM projects ORDER BY created_at DESC');
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/projects/:id', async (req, res) => {
  try {
    const project = await db.get('SELECT * FROM projects WHERE id = ?', [req.params.id]);
    if (!project) return res.status(404).json({ error: 'Project not found' });

    const rooms = await db.query('SELECT * FROM rooms WHERE project_id = ?', [req.params.id]);
    res.json({ ...project, rooms });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/projects/:id', async (req, res) => {
  try {
    await db.run('DELETE FROM projects WHERE id = ?', [req.params.id]);
    await db.run('DELETE FROM rooms WHERE project_id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Rooms endpoints
app.post('/api/rooms', async (req, res) => {
  const { project_id, name, length_m, width_m, height_m, design_requirements } = req.body;
  const id = 'room_' + Math.floor(Math.random() * 100000);

  try {
    await db.run(
      `INSERT INTO rooms (id, project_id, name, length_m, width_m, height_m, design_requirements, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [id, project_id, name, parseFloat(length_m), parseFloat(width_m), parseFloat(height_m), design_requirements]
    );
    
    // Update project room count
    await db.run('UPDATE projects SET room_count = room_count + 1 WHERE id = ?', [project_id]);

    res.status(201).json({ id, name, length_m, width_m, height_m, design_requirements });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Upload 4 raw photos for a room
app.post('/api/rooms/:id/photos', upload.array('photos', 4), async (req, res) => {
  const roomId = req.params.id;
  const fileUrls = req.files.map(file => `/uploads/${file.filename}`);

  try {
    await db.run('UPDATE rooms SET raw_photos = ? WHERE id = ?', [JSON.stringify(fileUrls), roomId]);
    res.json({ success: true, photos: fileUrls });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generate/Analyze design using Gemini
app.post('/api/rooms/:id/generate', async (req, res) => {
  const roomId = req.params.id;

  try {
    const room = await db.get('SELECT * FROM rooms WHERE id = ?', [roomId]);
    if (!room) return res.status(404).json({ error: 'Room not found' });

    const rawPhotos = room.raw_photos ? JSON.parse(room.raw_photos) : [];

    // Analyze using Gemini
    const result = await gemini.analyzeRoom(room, rawPhotos);

    // Validate layout boundaries and overlap
    const validation = gemini.validateLayout(
      { length_m: room.length_m, width_m: room.width_m },
      result.elements
    );

    // Clean existing elements/finishes for the room
    await db.run('DELETE FROM room_elements WHERE room_id = ?', [roomId]);
    await db.run('DELETE FROM room_finishes WHERE room_id = ?', [roomId]);

    // Save elements
    for (const el of result.elements) {
      const elId = 'el_' + Math.floor(Math.random() * 100000);
      await db.run(
        `INSERT INTO room_elements (id, room_id, type, width_m, depth_m, height_m, pos_x, pos_y, pos_wall, material)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          elId,
          roomId,
          el.type,
          el.dimensions.width_m,
          el.dimensions.depth_m,
          el.dimensions.height_m,
          el.position.x || 0.0,
          el.position.y || 0.0,
          el.position.wall || 'north',
          el.material || ''
        ]
      );
    }

    // Save finishes
    const finishId = 'fin_' + Math.floor(Math.random() * 100000);
    await db.run(
      `INSERT INTO room_finishes (id, room_id, flooring_material, flooring_area_m2, ceiling_type, ceiling_area_m2, paint_color, paint_area_m2)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        finishId,
        roomId,
        result.finishes.flooring.material,
        result.finishes.flooring.area_m2,
        result.finishes.ceiling.type,
        result.finishes.ceiling.area_m2,
        result.finishes.paint.color,
        result.finishes.paint.area_m2
      ]
    );

    // Generate mock images simulating rendering output
    const mockImageUrls = {
      primary: `https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=800&auto=format&fit=crop&q=60`,
      north: `https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&auto=format&fit=crop&q=60`,
      east: `https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=600&auto=format&fit=crop&q=60`,
      south: `https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=600&auto=format&fit=crop&q=60`,
      west: `https://images.unsplash.com/photo-1617806118233-18e1db207f62?w=600&auto=format&fit=crop&q=60`
    };

    await db.run(
      `UPDATE rooms SET 
         status = 'completed',
         validation_status = ?,
         generated_primary_image = ?,
         generated_north_image = ?,
         generated_east_image = ?,
         generated_south_image = ?,
         generated_west_image = ?
       WHERE id = ?`,
      [
        validation.valid ? 'passed' : 'failed: ' + validation.errors.join(' | '),
        mockImageUrls.primary,
        mockImageUrls.north,
        mockImageUrls.east,
        mockImageUrls.south,
        mockImageUrls.west,
        roomId
      ]
    );

    res.json({
      success: true,
      validation,
      elements: result.elements,
      finishes: result.finishes,
      images: mockImageUrls
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Iterative Edit requests
app.post('/api/rooms/:id/edit', async (req, res) => {
  const roomId = req.params.id;
  const { command } = req.body;

  try {
    const room = await db.get('SELECT * FROM rooms WHERE id = ?', [roomId]);
    if (!room) return res.status(404).json({ error: 'Room not found' });

    const elements = await db.query('SELECT * FROM room_elements WHERE room_id = ?', [roomId]);
    const finishes = await db.get('SELECT * FROM room_finishes WHERE room_id = ?', [roomId]);

    // Send context to Gemini for editing
    const prompt = `
Context: Room "${room.name}", size ${room.length_m}x${room.width_m}m.
Current furniture elements: ${JSON.stringify(elements)}
Current finishes: ${JSON.stringify(finishes)}

Edit Instruction: "${command}"

Apply this modification and return the complete updated room layout JSON in the same format. Update positions and dimensions matching the edit request. Avoid collision.
`;

    const response = await gemini.analyzeRoom({ ...room, design_requirements: prompt }, []);

    // Save updated design
    await db.run('DELETE FROM room_elements WHERE room_id = ?', [roomId]);
    for (const el of response.elements) {
      const elId = 'el_' + Math.floor(Math.random() * 100000);
      await db.run(
        `INSERT INTO room_elements (id, room_id, type, width_m, depth_m, height_m, pos_x, pos_y, pos_wall, material)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          elId,
          roomId,
          el.type,
          el.dimensions.width_m,
          el.dimensions.depth_m,
          el.dimensions.height_m,
          el.position.x || 0.0,
          el.position.y || 0.0,
          el.position.wall || 'north',
          el.material || ''
        ]
      );
    }

    res.json({ success: true, elements: response.elements, finishes: response.finishes });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Bill of Quantities (BOQ) calculations
app.get('/api/projects/:id/boq', async (req, res) => {
  const projectId = req.params.id;

  try {
    const rooms = await db.query('SELECT * FROM rooms WHERE project_id = ?', [projectId]);
    const boqReport = {
      rooms: [],
      materials_summary: {},
      grand_total_estimate: 0
    };

    // Prices dictionary (Mock unit prices in EGP)
    const unitPrices = {
      flooring_porcelain: 350, // per m2
      flooring_ceramic: 200,    // per m2
      ceiling_gypsum: 280,     // per m2
      paint_washable: 90,       // per m2
      wardrobe_wood: 4500,     // flat rate per unit
      bed_wood: 3500,          // flat rate per unit
      sofa: 5000               // flat rate
    };

    // Scrap/Wastage factor
    const scrapFactor = 1.10; // 10% allowance

    for (const room of rooms) {
      const elements = await db.query('SELECT * FROM room_elements WHERE room_id = ?', [room.id]);
      const finishes = await db.get('SELECT * FROM room_finishes WHERE room_id = ?', [room.id]);

      if (!finishes) continue;

      const roomBOQ = {
        room_name: room.name,
        finishes: [],
        elements: []
      };

      // Calculate Flooring
      const floorArea = finishes.flooring_area_m2;
      const floorTotalArea = floorArea * scrapFactor;
      const floorCost = floorTotalArea * unitPrices.flooring_porcelain;
      roomBOQ.finishes.push({
        type: 'flooring',
        material: finishes.flooring_material,
        net_area: floorArea,
        total_area_with_scrap: floorTotalArea,
        cost: floorCost
      });

      // Calculate Ceiling
      const ceilingArea = finishes.ceiling_area_m2;
      const ceilingCost = ceilingArea * unitPrices.ceiling_gypsum;
      roomBOQ.finishes.push({
        type: 'ceiling',
        material: finishes.ceiling_type,
        net_area: ceilingArea,
        total_area_with_scrap: ceilingArea,
        cost: ceilingCost
      });

      // Calculate Paint
      const paintArea = finishes.paint_area_m2;
      const paintTotalArea = paintArea * scrapFactor;
      const paintCost = paintTotalArea * unitPrices.paint_washable;
      roomBOQ.finishes.push({
        type: 'paint',
        material: finishes.paint_color,
        net_area: paintArea,
        total_area_with_scrap: paintTotalArea,
        cost: paintCost
      });

      // Add elements costs
      elements.forEach(el => {
        let cost = 1200; // base default furniture cost
        if (el.type.includes('سرير')) cost = unitPrices.bed_wood;
        if (el.type.includes('دولاب')) cost = unitPrices.wardrobe_wood;
        if (el.type.includes('كنبة')) cost = unitPrices.sofa;

        roomBOQ.elements.push({
          type: el.type,
          dimensions: `${el.width_m}x${el.depth_m}x${el.height_m}m`,
          material: el.material,
          cost
        });
      });

      boqReport.rooms.push(roomBOQ);
    }

    // Grand sum calculations
    boqReport.rooms.forEach(r => {
      r.finishes.forEach(f => {
        boqReport.grand_total_estimate += f.cost;
        if (!boqReport.materials_summary[f.material]) {
          boqReport.materials_summary[f.material] = 0;
        }
        boqReport.materials_summary[f.material] += f.total_area_with_scrap;
      });
      r.elements.forEach(el => {
        boqReport.grand_total_estimate += el.cost;
        if (!boqReport.materials_summary[el.type]) {
          boqReport.materials_summary[el.type] = 0;
        }
        boqReport.materials_summary[el.type] += 1;
      });
    });

    res.json(boqReport);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Start express server
const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend server is running on http://localhost:${PORT}`);
});
