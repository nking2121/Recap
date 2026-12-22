import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

/**
 * Where uploaded files are kept. With S3_BUCKET set (on AWS), files go to that S3 bucket;
 * otherwise, as on a computer running RECAP for testing, they go in the uploads folder.
 * Files are only ever handed out through RECAP's own routes, after its access checks.
 */
export interface FileStore {
  save(folder: string, data: Buffer, contentType: string): Promise<string>;
  read(key: string): Promise<Buffer>;
  remove(key: string): Promise<void>;
}

class LocalFileStore implements FileStore {
  constructor(private root: string) {}

  private pathOf(key: string) {
    const full = path.resolve(this.root, key);
    // A key can only point inside the uploads folder
    if (!full.startsWith(path.resolve(this.root) + path.sep)) throw new Error("Bad file key");
    return full;
  }

  async save(folder: string, data: Buffer) {
    const key = `${folder}/${randomUUID()}`;
    await fs.mkdir(path.dirname(this.pathOf(key)), { recursive: true });
    await fs.writeFile(this.pathOf(key), data);
    return key;
  }

  read(key: string) {
    return fs.readFile(this.pathOf(key));
  }

  async remove(key: string) {
    await fs.rm(this.pathOf(key), { force: true });
  }
}

class S3FileStore implements FileStore {
  private client = new S3Client({ region: process.env.AWS_REGION || "us-east-1" });
  constructor(private bucket: string) {}

  async save(folder: string, data: Buffer, contentType: string) {
    const key = `${folder}/${randomUUID()}`;
    await this.client.send(new PutObjectCommand({
      Bucket: this.bucket, Key: key, Body: data, ContentType: contentType, ServerSideEncryption: "AES256",
    }));
    return key;
  }

  async read(key: string) {
    const result = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
    return Buffer.from(await result.Body!.transformToByteArray());
  }

  async remove(key: string) {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }
}

export const fileStore: FileStore = process.env.S3_BUCKET
  ? new S3FileStore(process.env.S3_BUCKET)
  : new LocalFileStore(path.resolve(process.cwd(), "uploads"));
