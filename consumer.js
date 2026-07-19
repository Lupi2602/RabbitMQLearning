require('dotenv').config();
const amqp = require('amqplib');

const {
  RABBITMQ_HOST,
  RABBITMQ_PORT,
  RABBITMQ_USERNAME,
  RABBITMQ_PASSWORD,
  RABBITMQ_QUEUE,
} = process.env;

const RABBITMQ_URL = `amqp://${RABBITMQ_USERNAME}:${RABBITMQ_PASSWORD}@${RABBITMQ_HOST}:${RABBITMQ_PORT}`;

const MAX_RETRY = 5;
const RETRY_DELAY_MS = 3000;

async function startConsumer(retryCount = 0) {
  try {
    console.log(`[Consumer] Menghubungkan ke RabbitMQ di ${RABBITMQ_HOST}:${RABBITMQ_PORT}...`);
    const connection = await amqp.connect(RABBITMQ_URL);
    const channel = await connection.createChannel();

    // Pastikan queue ada
    await channel.assertQueue(RABBITMQ_QUEUE, {
      durable: true,
    });

    // Proses satu pesan dalam satu waktu
    channel.prefetch(1);

    console.log(`[Consumer] ✅ Terhubung! Menunggu pesan di queue "${RABBITMQ_QUEUE}"...`);
    console.log(`[Consumer] Tekan CTRL+C untuk berhenti.\n`);

    channel.consume(RABBITMQ_QUEUE, (msg) => {
      if (msg !== null) {
        try {
          const content = JSON.parse(msg.content.toString());

          console.log(`[Consumer] 📩 Pesan diterima:`);
          console.log(`           - Message  : ${content.message}`);
          console.log(`           - Timestamp: ${content.timestamp}`);
          console.log(`           - Sender   : ${content.sender}`);
          console.log('');

          // Acknowledge pesan — memberi tahu RabbitMQ pesan sudah diproses
          channel.ack(msg);

        } catch (parseError) {
          console.error('[Consumer] ❌ Gagal parse pesan:', parseError.message);
          // Reject pesan dan jangan masukkan kembali ke queue
          channel.nack(msg, false, false);
        }
      }
    });

    // Handle koneksi terputus
    connection.on('error', (err) => {
      console.error('[Consumer] Koneksi error:', err.message);
      reconnect();
    });

    connection.on('close', () => {
      console.warn('[Consumer] Koneksi ditutup. Mencoba reconnect...');
      reconnect();
    });

  } catch (error) {
    console.error(`[Consumer] ❌ Gagal terhubung: ${error.message}`);

    if (retryCount < MAX_RETRY) {
      console.log(`[Consumer] Mencoba ulang dalam ${RETRY_DELAY_MS / 1000} detik... (${retryCount + 1}/${MAX_RETRY})`);
      setTimeout(() => startConsumer(retryCount + 1), RETRY_DELAY_MS);
    } else {
      console.error('[Consumer] Gagal terhubung setelah beberapa percobaan. Program berhenti.');
      process.exit(1);
    }
  }
}

function reconnect() {
  setTimeout(() => startConsumer(0), RETRY_DELAY_MS);
}

startConsumer();
