import express from 'express'
import cors from 'cors'
import multer from 'multer'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import fs from 'fs/promises'
import dotenv from 'dotenv'

// Configuração
dotenv.config()
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const app = express()
const port = process.env.PORT || 5000
const uploadDir = process.env.UPLOAD_DIR || 'uploads'
const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173'

// Middleware
app.use(cors({ origin: corsOrigin }))
app.use(express.json())
app.use('/uploads', express.static(uploadDir))

// Configuração do Multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const type = req.path.split('/')[2] // videos, avatars, etc
    const dir = join(uploadDir, type)
    cb(null, dir)
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9)
    const ext = file.originalname.split('.').pop()
    cb(null, `${uniqueName}.${ext}`)
  }
})

const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB
  }
})

// Rotas
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' })
})

// Upload de vídeo
app.post('/api/upload', upload.single('video'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Nenhum arquivo enviado' })
    
    const videoData = {
      id: req.file.filename.split('.')[0],
      title: req.body.title || 'Sem título',
      description: req.body.description || '',
      filename: req.file.filename,
      uploadDate: new Date().toISOString()
    }

    const metaDir = join(uploadDir, 'metadata')
    await fs.writeFile(
      join(metaDir, `${videoData.id}.json`),
      JSON.stringify(videoData, null, 2)
    )

    res.json(videoData)
  } catch (err) {
    console.error('Erro no upload:', err)
    res.status(500).json({ message: 'Erro no upload do vídeo' })
  }
})

// Listar vídeos
app.get('/api/videos', async (req, res) => {
  try {
    const metaDir = join(uploadDir, 'metadata')
    const files = await fs.readdir(metaDir)
    const videos = await Promise.all(
      files
        .filter(f => f.endsWith('.json'))
        .map(async f => {
          const data = await fs.readFile(join(metaDir, f), 'utf8')
          return JSON.parse(data)
        })
    )
    res.json(videos.sort((a, b) => new Date(b.uploadDate) - new Date(a.uploadDate)))
  } catch (err) {
    console.error('Erro ao listar vídeos:', err)
    res.status(500).json({ message: 'Erro ao listar vídeos' })
  }
})

// Obter vídeo
app.get('/api/videos/:id', async (req, res) => {
  try {
    const metaDir = join(uploadDir, 'metadata')
    const data = await fs.readFile(join(metaDir, `${req.params.id}.json`), 'utf8')
    res.json(JSON.parse(data))
  } catch (err) {
    res.status(404).json({ message: 'Vídeo não encontrado' })
  }
})

// Atualizar vídeo
app.put('/api/videos/:id', async (req, res) => {
  try {
    const metaDir = join(uploadDir, 'metadata')
    const file = join(metaDir, `${req.params.id}.json`)
    const data = await fs.readFile(file, 'utf8')
    const video = JSON.parse(data)
    
    const updated = {
      ...video,
      title: req.body.title || video.title,
      description: req.body.description || video.description
    }
    
    await fs.writeFile(file, JSON.stringify(updated, null, 2))
    res.json(updated)
  } catch (err) {
    res.status(404).json({ message: 'Vídeo não encontrado' })
  }
})

// Excluir vídeo
app.delete('/api/videos/:id', async (req, res) => {
  try {
    const metaDir = join(uploadDir, 'metadata')
    const videoDir = join(uploadDir, 'videos')
    
    const data = await fs.readFile(join(metaDir, `${req.params.id}.json`), 'utf8')
    const video = JSON.parse(data)
    
    await Promise.all([
      fs.unlink(join(metaDir, `${req.params.id}.json`)),
      fs.unlink(join(videoDir, video.filename))
    ])
    
    res.json({ message: 'Vídeo excluído' })
  } catch (err) {
    res.status(404).json({ message: 'Vídeo não encontrado' })
  }
})

// Perfis
app.post('/api/profiles', async (req, res) => {
  try {
    const id = Date.now() + '-' + Math.round(Math.random() * 1E9)
    const profile = {
      id,
      displayName: req.body.displayName,
      bio: req.body.bio || '',
      links: req.body.links || [],
      createdAt: new Date().toISOString()
    }
    
    const profilesDir = join(uploadDir, 'profiles')
    await fs.writeFile(
      join(profilesDir, `${id}.json`),
      JSON.stringify(profile, null, 2)
    )
    
    res.json(profile)
  } catch (err) {
    res.status(500).json({ message: 'Erro ao criar perfil' })
  }
})

app.get('/api/profiles/:id', async (req, res) => {
  try {
    const profilesDir = join(uploadDir, 'profiles')
    const data = await fs.readFile(join(profilesDir, `${req.params.id}.json`), 'utf8')
    res.json(JSON.parse(data))
  } catch (err) {
    res.status(404).json({ message: 'Perfil não encontrado' })
  }
})

app.put('/api/profiles/:id', async (req, res) => {
  try {
    const profilesDir = join(uploadDir, 'profiles')
    const file = join(profilesDir, `${req.params.id}.json`)
    const data = await fs.readFile(file, 'utf8')
    const profile = JSON.parse(data)
    
    const updated = {
      ...profile,
      displayName: req.body.displayName || profile.displayName,
      bio: req.body.bio || profile.bio,
      links: req.body.links || profile.links
    }
    
    await fs.writeFile(file, JSON.stringify(updated, null, 2))
    res.json(updated)
  } catch (err) {
    res.status(404).json({ message: 'Perfil não encontrado' })
  }
})

app.delete('/api/profiles/:id', async (req, res) => {
  try {
    const profilesDir = join(uploadDir, 'profiles')
    await fs.unlink(join(profilesDir, `${req.params.id}.json`))
    res.json({ message: 'Perfil excluído' })
  } catch (err) {
    res.status(404).json({ message: 'Perfil não encontrado' })
  }
})

// Upload de avatar
app.post('/api/profiles/:id/avatar', upload.single('avatar'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Nenhum arquivo enviado' })
    
    const profilesDir = join(uploadDir, 'profiles')
    const file = join(profilesDir, `${req.params.id}.json`)
    const data = await fs.readFile(file, 'utf8')
    const profile = JSON.parse(data)
    
    // Remove avatar antigo se existir
    if (profile.avatarFile) {
      try {
        await fs.unlink(join(uploadDir, 'avatars', profile.avatarFile))
      } catch (err) {
        console.error('Erro ao remover avatar antigo:', err)
      }
    }
    
    const updated = {
      ...profile,
      avatarFile: req.file.filename
    }
    
    await fs.writeFile(file, JSON.stringify(updated, null, 2))
    res.json(updated)
  } catch (err) {
    console.error('Erro no upload do avatar:', err)
    res.status(500).json({ message: 'Erro no upload do avatar' })
  }
})

// Upload de banner
app.post('/api/profiles/:id/banner', upload.single('banner'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Nenhum arquivo enviado' })
    
    const profilesDir = join(uploadDir, 'profiles')
    const file = join(profilesDir, `${req.params.id}.json`)
    const data = await fs.readFile(file, 'utf8')
    const profile = JSON.parse(data)
    
    // Remove banner antigo se existir
    if (profile.bannerFile) {
      try {
        await fs.unlink(join(uploadDir, 'banners', profile.bannerFile))
      } catch (err) {
        console.error('Erro ao remover banner antigo:', err)
      }
    }
    
    const updated = {
      ...profile,
      bannerFile: req.file.filename
    }
    
    await fs.writeFile(file, JSON.stringify(updated, null, 2))
    res.json(updated)
  } catch (err) {
    console.error('Erro no upload do banner:', err)
    res.status(500).json({ message: 'Erro no upload do banner' })
  }
})

// Verificação de fundador
app.post('/api/founder/verify', async (req, res) => {
  try {
    const { profileId, code } = req.body
    if (code !== 'MONARCA-SSS') {
      return res.status(400).json({ message: 'Código inválido' })
    }
    
    const profilesDir = join(uploadDir, 'profiles')
    const file = join(profilesDir, `${profileId}.json`)
    const data = await fs.readFile(file, 'utf8')
    const profile = JSON.parse(data)
    
    const updated = {
      ...profile,
      isFounder: true
    }
    
    await fs.writeFile(file, JSON.stringify(updated, null, 2))
    res.json({ message: 'Fundador verificado', profile: updated })
  } catch (err) {
    res.status(404).json({ message: 'Perfil não encontrado' })
  }
})

// Logs
app.post('/api/logs', async (req, res) => {
  try {
    const log = {
      timestamp: new Date().toISOString(),
      ...req.body
    }
    
    const logsDir = join(uploadDir, 'logs')
    const filename = `${log.timestamp.split('T')[0]}.log`
    
    await fs.appendFile(
      join(logsDir, filename),
      JSON.stringify(log) + '\n'
    )
    
    res.json({ message: 'Log salvo' })
  } catch (err) {
    console.error('Erro ao salvar log:', err)
    res.status(500).json({ message: 'Erro ao salvar log' })
  }
})

// Criar diretórios se não existirem
const dirs = [
  uploadDir,
  join(uploadDir, 'videos'),
  join(uploadDir, 'metadata'),
  join(uploadDir, 'avatars'),
  join(uploadDir, 'banners'),
  join(uploadDir, 'profiles'),
  join(uploadDir, 'logs')
]

Promise.all(
  dirs.map(dir => fs.mkdir(dir, { recursive: true }))
).then(() => {
  app.listen(port, () => {
    console.log(`API de upload ouvindo em http://localhost:${port}`)
  })
}).catch(err => {
  console.error('Erro ao criar diretórios:', err)
  process.exit(1)
})