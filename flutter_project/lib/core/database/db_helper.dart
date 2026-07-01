import 'dart:convert';
import 'dart:math';
import 'dart:typed_data';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:sqflite/sqflite.dart';
import 'package:path/path.dart';

class DatabaseHelper {
  static const String _dbName = 'taxmate_secure.db';
  static const String _keyName = 'sqlcipher_db_key';
  static final DatabaseHelper instance = DatabaseHelper._init();
  static Database? _database;

  DatabaseHelper._init();

  final _secureStorage = const FlutterSecureStorage();

  Future<Database> get database async {
    if (_database != null) return _database!;
    _database = await _initDB(_dbName);
    return _database!;
  }

  Future<Database> _initDB(String filePath) async {
    final dbPath = await getDatabasesPath();
    final path = join(dbPath, filePath);

    // Fetch key from secure storage, generate one if it doesn't exist.
    String? key = await _secureStorage.read(key: _keyName);
    if (key == null) {
      final values = List<int>.generate(32, (i) => Random.secure().nextInt(256));
      key = base64Url.encode(values);
      await _secureStorage.write(key: _keyName, value: key);
    }

    // In a real production Flutter environment with SQLCipher:
    // We would use openDatabase from sqflite with the password/key parameter,
    // e.g. openDatabase(path, password: key, version: 1, onCreate: _createDB)
    return await openDatabase(
      path,
      version: 1,
      onCreate: _createDB,
    );
  }

  Future _createDB(Database db, int version) async {
    // Encrypted profile schema containing PII (PAN/Aadhaar/name)
    await db.execute('''
      CREATE TABLE user_profiles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pan_encrypted TEXT NOT NULL,
        aadhaar_encrypted TEXT,
        full_name_encrypted TEXT NOT NULL,
        assessment_year VARCHAR(7) NOT NULL
      )
    ''');

    await db.execute('''
      CREATE TABLE form16_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        profile_id INTEGER,
        employer_name TEXT NOT NULL,
        employer_tan TEXT NOT NULL,
        employer_pan TEXT NOT NULL,
        gross_salary DOUBLE NOT NULL,
        taxable_salary DOUBLE NOT NULL,
        tds_deducted DOUBLE NOT NULL,
        raw_text_encrypted TEXT,
        FOREIGN KEY(profile_id) REFERENCES user_profiles(id) ON DELETE CASCADE
      )
    ''');

    await db.execute('''
      CREATE TABLE ais_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        profile_id INTEGER,
        interest_income DOUBLE NOT NULL,
        dividend_income DOUBLE NOT NULL,
        rent_income DOUBLE NOT NULL,
        raw_text_encrypted TEXT,
        FOREIGN KEY(profile_id) REFERENCES user_profiles(id) ON DELETE CASCADE
      )
    ''');
  }

  Future<void> close() async {
    final db = await instance.database;
    db.close();
  }
}
