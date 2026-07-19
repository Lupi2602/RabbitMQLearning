# Sistem Antrian Pesan RabbitMQ

Contoh implementasi antrian pesan (message queue) berbasis **RabbitMQ** yang dibangun dengan **Node.js**, memanfaatkan library `amqplib`.

---

## Yang Perlu Disiapkan Terlebih Dahulu

Sebelum sistem ini dapat dijalankan, pastikan komponen berikut sudah ada di mesin Anda:

- [Node.js](https://nodejs.org/) versi 16 ke atas
- RabbitMQ sudah terpasang dan **sedang aktif** secara lokal
  - Secara bawaan berjalan pada `localhost:5672`
  - Login default menggunakan `guest` / `guest`

### Memasang RabbitMQ di Komputer Lokal

**Windows:**
Unduh installer melalui https://www.rabbitmq.com/install-windows.html
(Karena RabbitMQ bergantung pada Erlang, pasang Erlang lebih dulu — tautannya tersedia di halaman tersebut)

**macOS:**
```bash
brew install rabbitmq
brew services start rabbitmq
```

**Ubuntu/Debian:**
```bash
sudo apt-get install rabbitmq-server
sudo systemctl start rabbitmq-server
```

---

## Proses Instalasi

Setelah project ini di-clone atau diunduh, install seluruh dependency-nya dengan:

```bash
npm install
```

---

## Pengaturan Konfigurasi

Bila konfigurasi RabbitMQ lokal Anda berbeda dari nilai bawaan, sesuaikan berkas `.env` berikut:

```env
RABBITMQ_HOST=localhost
RABBITMQ_PORT=5672
RABBITMQ_USERNAME=guest
RABBITMQ_PASSWORD=guest
RABBITMQ_QUEUE=simple_queue
```

---

## Menjalankan Aplikasi

### 1. Menyalakan Consumer (penerima pesan)

Buka **terminal pertama**, lalu jalankan perintah:

```bash
node consumer.js
```

Consumer akan terus aktif menunggu kedatangan pesan baru. Berikut contoh tampilan yang seharusnya muncul:

```
[Consumer] Menghubungkan ke RabbitMQ di localhost:5672...
[Consumer] ✅ Terhubung! Menunggu pesan di queue "simple_queue"...
[Consumer] Tekan CTRL+C untuk berhenti.
```

---

### 2. Menjalankan Producer (pengirim pesan)

Buka **terminal kedua**, lalu kirimkan pesan dengan perintah:

```bash
# Menggunakan pesan bawaan
node producer.js

# Mengirim pesan sesuai keinginan
node producer.js "Halo Dunia!"
node producer.js "Pesanan #1234 telah dikonfirmasi"
```

Tampilan yang seharusnya muncul di terminal producer:

```
[Producer] Menghubungkan ke RabbitMQ di localhost:5672...
[Producer] ✅ Pesan terkirim ke queue "simple_queue":
           "Halo Dunia!"
```

---

## Skenario Pengujian

### Pengujian 1 — Pengiriman dan Penerimaan Pesan Dasar

**Langkah-langkah:**
1. Nyalakan consumer di terminal 1: `node consumer.js`
2. Kirim pesan lewat producer di terminal 2: `node producer.js "Tes pesan pertama"`

**Hasil yang diharapkan pada terminal consumer:**
```
[Consumer] 📩 Pesan diterima:
           - Message  : Tes pesan pertama
           - Timestamp: 2024-01-01T00:00:00.000Z
           - Sender   : producer.js
```

---

### Pengujian 2 — Mengirim Beberapa Pesan Berurutan

**Langkah-langkah:**
1. Nyalakan consumer di terminal 1
2. Di terminal 2, jalankan perintah-perintah berikut satu demi satu:

```bash
node producer.js "Pesan pertama"
node producer.js "Pesan kedua"
node producer.js "Pesan ketiga"
```

**Hasil yang diharapkan:** Ketiga pesan diterima dan ditampilkan oleh consumer sesuai urutan pengirimannya.

---

### Pengujian 3 — Ketahanan Pesan Saat Consumer Belum Aktif (Durability)

Baik queue maupun pesan bersifat `durable` dan `persistent`, sehingga pesan tetap aman tersimpan walau consumer belum siap menerimanya.

**Langkah-langkah:**
1. **Pastikan consumer dalam keadaan mati/tidak berjalan**
2. Kirim beberapa pesan melalui producer:
```bash
   node producer.js "Pesan antrian 1"
   node producer.js "Pesan antrian 2"
   node producer.js "Pesan antrian 3"
```
3. Setelah itu, baru nyalakan consumer: `node consumer.js`

**Hasil yang diharapkan:** Begitu aktif, consumer langsung memproses seluruh pesan yang sudah menumpuk di antrian.

---

### Pengujian 4 — Mekanisme Koneksi Ulang Otomatis (Retry)

Consumer dilengkapi fitur retry otomatis apabila koneksi ke RabbitMQ tidak dapat dilakukan.

**Langkah-langkah:**
1. **Matikan terlebih dahulu** layanan RabbitMQ
2. Jalankan consumer: `node consumer.js`
3. Amati proses retry yang berjalan, kemudian **aktifkan kembali** RabbitMQ

**Hasil yang diharapkan:** Consumer akan mencoba menyambung ulang setiap interval 3 detik, dengan batas maksimal 5 kali percobaan.

```
[Consumer] ❌ Gagal terhubung: connect ECONNREFUSED 127.0.0.1:5672
[Consumer] Mencoba ulang dalam 3 detik... (1/5)
[Consumer] Mencoba ulang dalam 3 detik... (2/5)
...
```

---

## Susunan Berkas Project

```
rabbitmq-simple/
├── producer.js     # Pengirim pesan ke queue
├── consumer.js     # Penerima & pemroses pesan dari queue
├── .env            # Konfigurasi koneksi RabbitMQ
├── package.json    # Dependency Node.js
└── README.md       # Dokumentasi & panduan pengujian
```

---

## Panduan Mengatasi Masalah

| Error | Kemungkinan Penyebab | Solusi |
|---|---|---|
| `ECONNREFUSED 127.0.0.1:5672` | Layanan RabbitMQ belum menyala | Jalankan/start service RabbitMQ |
| `ACCESS_REFUSED` | Username atau password tidak sesuai | Cek kembali isi `.env` |
| `NOT_FOUND - no queue` | Queue belum terbentuk | Jalankan consumer lebih dulu |
| `MODULE_NOT_FOUND` | Dependency belum ter-install | Jalankan `npm install` |