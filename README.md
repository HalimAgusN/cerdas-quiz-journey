# Cerdas Quiz Journey

Buat Website QuizLearn



Buat website bernama QuizLearn, sebuah platform pembelajaran dan kuis online sederhana untuk siswa dan administrator.



Gunakan desain modern, minimalis, rapi, responsif, dengan kombinasi warna biru dan putih. Gunakan Bahasa Indonesia.



1. Halaman utama



- Logo QuizLearn.

- Deskripsi singkat website.

- Tombol Login.

- Tombol Daftar.



2. Login dan registrasi



- Login menggunakan Gmail dan password.

- Registrasi siswa menggunakan nama, Gmail, dan password.

- Fitur lupa password.

- Login admin secara khusus.

- Gunakan Supabase Auth.

- Admin tidak bisa dibuat melalui pendaftaran siswa biasa.



3. Dashboard siswa



Tampilkan:



- Nama siswa.

- Daftar mata pelajaran.

- Materi pembelajaran.

- Kuis yang tersedia.

- Nilai kuis.

- Tombol logout.



4. Mata pelajaran



Sediakan 8 mata pelajaran:



1. Matematika.

2. Bahasa Indonesia.

3. Bahasa Inggris.

4. IPA.

5. IPS.

6. Pendidikan Agama.

7. PPKn.

8. Informatika.



Setiap mata pelajaran memiliki materi singkat dan kuis.



5. Fitur kuis



- Soal pilihan ganda.

- Empat pilihan jawaban.

- Timer pengerjaan.

- Tombol lanjut dan kembali.

- Penilaian otomatis.

- Hasil nilai setelah selesai.

- Simpan riwayat nilai siswa.



6. Dashboard admin



Admin memiliki fitur:



- Melihat jumlah siswa.

- Menambah dan menghapus materi.

- Menambah dan mengedit mata pelajaran.

- Membuat, mengedit, dan menghapus kuis.

- Menambahkan soal dan pilihan jawaban.

- Melihat nilai seluruh siswa.



7. Database dan keamanan



Gunakan Supabase untuk:



- Autentikasi akun.

- Penyimpanan data siswa.

- Penyimpanan materi.

- Penyimpanan soal kuis.

- Penyimpanan hasil nilai.



Gunakan Row Level Security (RLS).

Siswa hanya boleh melihat hasil nilainya sendiri.

Admin memiliki hak pengelolaan sesuai perannya.

Jangan menyimpan password secara manual atau menampilkan kunci jawaban sebelum kuis selesai.



8. Ketentuan desain dan fungsi



- Tampilan sederhana dan mudah digunakan.

- Prioritaskan kenyamanan pengguna HP.

- Jangan menambahkan fitur yang tidak diperlukan.

- Semua tombol harus berfungsi.

- Jangan menggunakan data dummy sebagai pengganti database.

- Jangan mengubah desain secara berlebihan.

- Pastikan login, materi, kuis, dan penyimpanan nilai berjalan dengan baik.



Bangun website secara bertahap dan pastikan semua fitur utama dapat digunakan.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://cerdas-quiz-journey.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/1bda53e0-51f7-4675-ae04-2458b27a3fa5).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
