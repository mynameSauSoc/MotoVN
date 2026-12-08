-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Win64 (AMD64)
--
-- Host: 127.0.0.1    Database: v2_xe_may_
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `v2_xe_may_`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `v2_xe_may_` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */;

USE `v2_xe_may_`;

--
-- Table structure for table `cai_dat`
--

DROP TABLE IF EXISTS `cai_dat`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cai_dat` (
  `khoa` varchar(80) NOT NULL,
  `gia_tri` text DEFAULT NULL,
  `nhom` varchar(50) NOT NULL DEFAULT 'thuong_hieu',
  `mo_ta` varchar(255) DEFAULT NULL,
  `ngay_cap_nhat` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`khoa`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cai_dat`
--

LOCK TABLES `cai_dat` WRITE;
/*!40000 ALTER TABLE `cai_dat` DISABLE KEYS */;
INSERT INTO `cai_dat` VALUES ('dia_chi_tru_so','Số 68 Phố Huế, Hai Bà Trưng, Hà Nội','lien_he','Địa chỉ showroom chính','2026-12-01 08:32:57'),('don_vi_tien_te','₫','tai_chinh','Đơn vị tiền tệ hiển thị','2026-12-01 08:32:57'),('email_lien_he','cskh@motovn.vn','lien_he','Email liên hệ chính thức','2026-12-01 08:32:57'),('hero_badge','BỘ SƯU TẬP XE CHÍNH HÃNG 2026','giao_dien','Nhãn nhỏ phía trên tiêu đề Hero','2026-12-01 08:32:57'),('hero_subtitle','Giá niêm yết minh bạch • Đặt cọc online giữ số khung ngay • Trả trước chỉ từ 10% (Lãi suất 8%/năm)','giao_dien','Mô tả ngắn trang chủ','2026-12-01 08:32:57'),('hero_title','Lái chất riêng. Chốt xe trong vài phút.','giao_dien','Tiêu đề chính trang chủ','2026-12-01 08:32:57'),('hotline','1900 6868','lien_he','Số hotline hỗ trợ khách hàng','2026-12-01 08:32:57'),('lai_suat_nam','8','tai_chinh','Lãi suất trả góp %/năm','2026-12-01 08:32:57'),('logo_text','MotoVN','thuong_hieu','Chữ cạnh biểu tượng logo','2026-12-01 08:32:57'),('mau_chu_dao','#E11D48','giao_dien','Mã màu nhấn chủ đạo (Hex)','2026-12-01 08:32:57'),('nut_dat_coc','Đặt cọc giữ xe (10%)','nhan_nut','Nhãn nút đặt cọc giữ xe','2026-12-01 08:32:57'),('nut_mua_ngay','Mua trả góp / Tạo đơn','nhan_nut','Nhãn nút mua / tạo đơn','2026-12-01 08:32:57'),('slogan','Hệ thống phân phối xe máy chính hãng & trả góp 0% rườm rà','thuong_hieu','Slogan thương hiệu','2026-12-01 08:32:57'),('ten_thuong_hieu','MotoVN','thuong_hieu','Tên thương hiệu hiển thị trên toàn hệ thống','2026-12-01 08:32:57'),('ty_le_coc_mac_dinh','10','tai_chinh','Phần trăm đặt cọc giữ xe','2026-12-01 08:32:57');
/*!40000 ALTER TABLE `cai_dat` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cong_no_tra_gop`
--

DROP TABLE IF EXISTS `cong_no_tra_gop`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cong_no_tra_gop` (
  `ma_cong_no` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_hop_dong` bigint(20) unsigned NOT NULL,
  `tong_goc_phai_tra` decimal(15,2) NOT NULL,
  `tong_goc_da_tra` decimal(15,2) NOT NULL DEFAULT 0.00,
  `tong_lai_da_tra` decimal(15,2) NOT NULL DEFAULT 0.00,
  `du_no_goc` decimal(15,2) NOT NULL,
  `ngay_cap_nhat` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`ma_cong_no`),
  UNIQUE KEY `ma_hop_dong` (`ma_hop_dong`),
  CONSTRAINT `fk_cong_no_hop_dong` FOREIGN KEY (`ma_hop_dong`) REFERENCES `hop_dong_tra_gop` (`ma_hop_dong`),
  CONSTRAINT `ck_cong_no_goc` CHECK (`tong_goc_phai_tra` >= 0 and `tong_goc_da_tra` >= 0 and `tong_goc_da_tra` <= `tong_goc_phai_tra` and `du_no_goc` = `tong_goc_phai_tra` - `tong_goc_da_tra`),
  CONSTRAINT `ck_cong_no_lai` CHECK (`tong_lai_da_tra` >= 0)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cong_no_tra_gop`
--

LOCK TABLES `cong_no_tra_gop` WRITE;
/*!40000 ALTER TABLE `cong_no_tra_gop` DISABLE KEYS */;
/*!40000 ALTER TABLE `cong_no_tra_gop` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cua_hang`
--

DROP TABLE IF EXISTS `cua_hang`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cua_hang` (
  `ma_cua_hang` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ten_cua_hang` varchar(150) NOT NULL,
  `dia_chi` varchar(255) NOT NULL,
  `so_dien_thoai` varchar(20) DEFAULT NULL,
  `ma_admin` bigint(20) unsigned NOT NULL,
  `trang_thai` enum('hoat_dong','ngung_hoat_dong') NOT NULL DEFAULT 'hoat_dong',
  `ngay_tao` datetime NOT NULL DEFAULT current_timestamp(),
  `ngay_cap_nhat` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`ma_cua_hang`),
  UNIQUE KEY `uq_cua_hang_admin` (`ma_admin`),
  CONSTRAINT `fk_cua_hang_admin` FOREIGN KEY (`ma_admin`) REFERENCES `tai_khoan` (`ma_tai_khoan`)
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cua_hang`
--

LOCK TABLES `cua_hang` WRITE;
/*!40000 ALTER TABLE `cua_hang` DISABLE KEYS */;
INSERT INTO `cua_hang` VALUES (1,'Cửa hàng MotoVN Hà Nội','Số 68 Phố Huế, Hai Bà Trưng, Hà Nội','024 3888 6868',3,'hoat_dong','2026-10-15 14:23:03','2026-12-01 08:32:58'),(14,'Cửa hàng MotoVN TP.HCM','Số 215 Nguyễn Thị Minh Khai, Quận 1, TP.HCM','028 3999 8686',6,'hoat_dong','2026-12-01 08:32:58','2026-12-01 08:32:58');
/*!40000 ALTER TABLE `cua_hang` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8 */ ;
/*!50003 SET character_set_results = utf8 */ ;
/*!50003 SET collation_connection  = utf8_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_cua_hang_admin_insert` BEFORE INSERT ON `cua_hang` FOR EACH ROW BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM tai_khoan tk JOIN vai_tro vt ON vt.ma_vai_tro=tk.ma_vai_tro
    WHERE tk.ma_tai_khoan=NEW.ma_admin AND LOWER(vt.ten_vai_tro)='admin'
      AND tk.trang_thai='hoat_dong'
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Cua hang phai co tai khoan Admin dang hoat dong';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8 */ ;
/*!50003 SET character_set_results = utf8 */ ;
/*!50003 SET collation_connection  = utf8_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_cua_hang_admin_update` BEFORE UPDATE ON `cua_hang` FOR EACH ROW BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM tai_khoan tk JOIN vai_tro vt ON vt.ma_vai_tro=tk.ma_vai_tro
    WHERE tk.ma_tai_khoan=NEW.ma_admin AND LOWER(vt.ten_vai_tro)='admin'
      AND tk.trang_thai='hoat_dong'
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Admin phu trach phai dang hoat dong';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `danh_gia_xe`
--

DROP TABLE IF EXISTS `danh_gia_xe`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `danh_gia_xe` (
  `ma_danh_gia` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_tai_khoan` bigint(20) unsigned NOT NULL,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `so_sao` tinyint(3) unsigned NOT NULL,
  `noi_dung` text DEFAULT NULL,
  `trang_thai` enum('cho_duyet','da_duyet','tu_choi') NOT NULL DEFAULT 'cho_duyet',
  `ngay_tao` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma_danh_gia`),
  UNIQUE KEY `uq_danh_gia` (`ma_tai_khoan`,`ma_xe`),
  KEY `fk_danh_gia_xe` (`ma_xe`),
  CONSTRAINT `fk_danh_gia_tai_khoan` FOREIGN KEY (`ma_tai_khoan`) REFERENCES `tai_khoan` (`ma_tai_khoan`),
  CONSTRAINT `fk_danh_gia_xe` FOREIGN KEY (`ma_xe`) REFERENCES `xe_may` (`ma_xe`),
  CONSTRAINT `ck_so_sao` CHECK (`so_sao` between 1 and 5)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `danh_gia_xe`
--

LOCK TABLES `danh_gia_xe` WRITE;
/*!40000 ALTER TABLE `danh_gia_xe` DISABLE KEYS */;
INSERT INTO `danh_gia_xe` VALUES (1,4,4,5,'Xe nhận tại showroom Hà Nội rất mới, nhân viên hỗ trợ kiểm tra số khung số máy rõ ràng, đặt cọc online cực nhanh.','da_duyet','2026-12-01 08:32:59'),(2,5,4,4,'Lãi suất trả góp 8%/năm tính minh bạch từng tháng, thủ tục nhận xe trong ngày, rất hài lòng!','da_duyet','2026-12-01 08:32:59'),(3,4,7,5,'Xe nhận tại showroom Hà Nội rất mới, nhân viên hỗ trợ kiểm tra số khung số máy rõ ràng, đặt cọc online cực nhanh.','da_duyet','2026-12-01 08:32:59'),(4,5,7,4,'Lãi suất trả góp 8%/năm tính minh bạch từng tháng, thủ tục nhận xe trong ngày, rất hài lòng!','da_duyet','2026-12-01 08:32:59'),(5,4,8,5,'Xe nhận tại showroom Hà Nội rất mới, nhân viên hỗ trợ kiểm tra số khung số máy rõ ràng, đặt cọc online cực nhanh.','da_duyet','2026-12-01 08:32:59'),(6,5,8,4,'Lãi suất trả góp 8%/năm tính minh bạch từng tháng, thủ tục nhận xe trong ngày, rất hài lòng!','da_duyet','2026-12-01 08:32:59'),(7,4,9,5,'Xe nhận tại showroom Hà Nội rất mới, nhân viên hỗ trợ kiểm tra số khung số máy rõ ràng, đặt cọc online cực nhanh.','da_duyet','2026-12-01 08:32:59'),(8,5,9,4,'Lãi suất trả góp 8%/năm tính minh bạch từng tháng, thủ tục nhận xe trong ngày, rất hài lòng!','da_duyet','2026-12-01 08:32:59');
/*!40000 ALTER TABLE `danh_gia_xe` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `dat_coc`
--

DROP TABLE IF EXISTS `dat_coc`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `dat_coc` (
  `ma_dat_coc` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_tai_khoan` bigint(20) unsigned NOT NULL,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `ma_xe_cu_the` bigint(20) unsigned NOT NULL,
  `ma_cua_hang` bigint(20) unsigned DEFAULT NULL,
  `gia_xe_khi_coc` decimal(15,2) DEFAULT NULL,
  `so_tien_coc` decimal(15,2) NOT NULL,
  `trang_thai` enum('cho_xac_nhan','da_xac_nhan','da_thanh_toan','da_huy','da_hoan_coc') NOT NULL DEFAULT 'cho_xac_nhan',
  `ghi_chu` text DEFAULT NULL,
  `ngay_dat` datetime NOT NULL DEFAULT current_timestamp(),
  `ma_xe_dang_giu` bigint(20) unsigned GENERATED ALWAYS AS (case when `trang_thai` in (_utf8mb4'cho_xac_nhan',_utf8mb4'da_xac_nhan',_utf8mb4'da_thanh_toan') then `ma_xe_cu_the` else NULL end) STORED,
  PRIMARY KEY (`ma_dat_coc`),
  UNIQUE KEY `uq_xe_dang_giu` (`ma_xe_dang_giu`),
  KEY `idx_dat_coc_ma_xe_cu_the` (`ma_xe_cu_the`),
  KEY `fk_coc_tai_khoan` (`ma_tai_khoan`),
  KEY `fk_coc_xe` (`ma_xe`),
  KEY `idx_coc_cua_hang` (`ma_cua_hang`),
  CONSTRAINT `fk_coc_cua_hang` FOREIGN KEY (`ma_cua_hang`) REFERENCES `cua_hang` (`ma_cua_hang`),
  CONSTRAINT `fk_coc_tai_khoan` FOREIGN KEY (`ma_tai_khoan`) REFERENCES `tai_khoan` (`ma_tai_khoan`),
  CONSTRAINT `fk_coc_xe` FOREIGN KEY (`ma_xe`) REFERENCES `xe_may` (`ma_xe`),
  CONSTRAINT `fk_coc_xe_cu_the` FOREIGN KEY (`ma_xe_cu_the`) REFERENCES `xe_cu_the` (`ma_xe_cu_the`),
  CONSTRAINT `ck_so_tien_coc` CHECK (`so_tien_coc` > 0)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `dat_coc`
--

LOCK TABLES `dat_coc` WRITE;
/*!40000 ALTER TABLE `dat_coc` DISABLE KEYS */;
INSERT INTO `dat_coc` VALUES (2,4,4,3,1,32500000.00,3250000.00,'cho_xac_nhan','Kiem thu dat coc Honda Vision','2026-10-15 14:25:15',3);
/*!40000 ALTER TABLE `dat_coc` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_kiem_tra_xe_dat_coc` BEFORE INSERT ON `dat_coc` FOR EACH ROW BEGIN
    DECLARE v_ma_xe BIGINT UNSIGNED;

    SELECT ma_xe
    INTO v_ma_xe
    FROM xe_cu_the
    WHERE ma_xe_cu_the = NEW.ma_xe_cu_the;

    IF v_ma_xe IS NULL OR NEW.ma_xe <> v_ma_xe THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Ma xe trong phieu coc khong khop voi xe cu the';
    END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_dat_coc_10_phan_tram` BEFORE INSERT ON `dat_coc` FOR EACH ROW BEGIN
    DECLARE v_gia DECIMAL(15,2);

    SELECT gia_niem_yet
    INTO v_gia
    FROM xe_may
    WHERE ma_xe = NEW.ma_xe;

    IF v_gia IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Khong tim thay gia xe may';
    END IF;

    SET NEW.gia_xe_khi_coc = v_gia;

    IF NEW.so_tien_coc IS NULL
       OR NEW.so_tien_coc <> ROUND(v_gia * 0.10, 2) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Tien dat coc phai bang 10% gia xe';
    END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8 */ ;
/*!50003 SET character_set_results = utf8 */ ;
/*!50003 SET collation_connection  = utf8_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `v2_coc_guard_insert` BEFORE INSERT ON `dat_coc` FOR EACH ROW BEGIN
  DECLARE v_status VARCHAR(30);
  DECLARE v_xe BIGINT UNSIGNED;
  SELECT ma_xe, trang_thai INTO v_xe, v_status
  FROM xe_cu_the WHERE ma_xe_cu_the=NEW.ma_xe_cu_the FOR UPDATE;
  IF v_xe IS NULL OR v_xe <> NEW.ma_xe THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Xe coc khong ton tai hoac khong khop';
  END IF;
  IF NEW.trang_thai IN ('cho_xac_nhan','da_xac_nhan','da_thanh_toan') THEN
    IF v_status <> 'con_ban' THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Xe khong con trong trang thai con_ban';
    END IF;
    IF EXISTS(SELECT 1 FROM don_hang WHERE ma_xe_cu_the=NEW.ma_xe_cu_the AND trang_thai<>'da_huy') THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Xe da co don hang hieu luc';
    END IF;
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8 */ ;
/*!50003 SET character_set_results = utf8 */ ;
/*!50003 SET collation_connection  = utf8_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_coc_tu_gan_cua_hang_insert` BEFORE INSERT ON `dat_coc` FOR EACH ROW BEGIN
  DECLARE v_ch BIGINT UNSIGNED;
  SET v_ch = (SELECT ma_cua_hang FROM xe_cu_the WHERE ma_xe_cu_the=NEW.ma_xe_cu_the);
  IF v_ch IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Xe chua thuoc cua hang';
  END IF;
  SET NEW.ma_cua_hang=v_ch;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8 */ ;
/*!50003 SET character_set_results = utf8 */ ;
/*!50003 SET collation_connection  = utf8_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `v2_coc_sync_insert` AFTER INSERT ON `dat_coc` FOR EACH ROW BEGIN
  IF NEW.trang_thai IN ('cho_xac_nhan','da_xac_nhan','da_thanh_toan') THEN
    UPDATE xe_cu_the SET trang_thai='da_dat_coc' WHERE ma_xe_cu_the=NEW.ma_xe_cu_the;
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_kiem_tra_cap_nhat_dat_coc` BEFORE UPDATE ON `dat_coc` FOR EACH ROW BEGIN
    DECLARE v_ma_xe BIGINT UNSIGNED;

    SELECT ma_xe
    INTO v_ma_xe
    FROM xe_cu_the
    WHERE ma_xe_cu_the = NEW.ma_xe_cu_the;

    IF v_ma_xe IS NULL OR NEW.ma_xe <> v_ma_xe THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Ma xe trong phieu coc khong hop le';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM don_hang
        WHERE ma_dat_coc = OLD.ma_dat_coc
    ) THEN
        IF NEW.ma_tai_khoan <> OLD.ma_tai_khoan
           OR NEW.ma_xe_cu_the <> OLD.ma_xe_cu_the
           OR NEW.ma_xe <> OLD.ma_xe THEN

            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Khong duoc doi khach hoac xe cua coc da co don hang';
        END IF;
    END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_cap_nhat_coc_10_phan_tram` BEFORE UPDATE ON `dat_coc` FOR EACH ROW BEGIN
    IF NOT (NEW.ma_xe <=> OLD.ma_xe)
       OR NOT (NEW.ma_xe_cu_the <=> OLD.ma_xe_cu_the) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Khong duoc doi xe sau khi dat coc';
    END IF;

    SET NEW.gia_xe_khi_coc = OLD.gia_xe_khi_coc;

    IF NEW.gia_xe_khi_coc IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Don coc chua co gia xe da chot';
    END IF;

    IF NEW.so_tien_coc IS NULL
       OR NEW.so_tien_coc <> ROUND(NEW.gia_xe_khi_coc * 0.10, 2) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Tien dat coc phai bang 10% gia da chot';
    END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8 */ ;
/*!50003 SET character_set_results = utf8 */ ;
/*!50003 SET collation_connection  = utf8_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `v2_coc_guard_update` BEFORE UPDATE ON `dat_coc` FOR EACH ROW BEGIN
  DECLARE v_status VARCHAR(30);
  SELECT trang_thai INTO v_status FROM xe_cu_the
  WHERE ma_xe_cu_the=OLD.ma_xe_cu_the FOR UPDATE;
  IF OLD.trang_thai IN ('da_huy','da_hoan_coc') AND NEW.trang_thai<>OLD.trang_thai THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Coc da dong khong duoc kich hoat lai';
  END IF;
  IF NEW.trang_thai IN ('da_huy','da_hoan_coc') AND OLD.trang_thai<>NEW.trang_thai
     AND EXISTS(SELECT 1 FROM don_hang WHERE ma_dat_coc=OLD.ma_dat_coc AND trang_thai<>'da_huy') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Phai huy don hang truoc khi huy/hoan coc';
  END IF;
  IF OLD.trang_thai NOT IN ('cho_xac_nhan','da_xac_nhan','da_thanh_toan')
     AND NEW.trang_thai IN ('cho_xac_nhan','da_xac_nhan','da_thanh_toan') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Khong duoc kich hoat lai coc da dong';
  END IF;
  IF v_status='da_ban' AND NEW.trang_thai<>OLD.trang_thai THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Xe da ban, khong doi trang thai coc';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8 */ ;
/*!50003 SET character_set_results = utf8 */ ;
/*!50003 SET collation_connection  = utf8_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_coc_tu_gan_cua_hang_update` BEFORE UPDATE ON `dat_coc` FOR EACH ROW BEGIN
  IF NOT (NEW.ma_cua_hang <=> OLD.ma_cua_hang) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Khong duoc doi cua hang cua phieu coc';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8 */ ;
/*!50003 SET character_set_results = utf8 */ ;
/*!50003 SET collation_connection  = utf8_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `v2_coc_sync_update` AFTER UPDATE ON `dat_coc` FOR EACH ROW BEGIN
  IF NEW.trang_thai<>OLD.trang_thai THEN
    IF NEW.trang_thai IN ('da_huy','da_hoan_coc') THEN
      UPDATE xe_cu_the SET trang_thai=CASE
        WHEN EXISTS(SELECT 1 FROM don_hang WHERE ma_xe_cu_the=NEW.ma_xe_cu_the AND trang_thai='hoan_thanh') THEN 'da_ban'
        WHEN EXISTS(SELECT 1 FROM don_hang WHERE ma_xe_cu_the=NEW.ma_xe_cu_the AND trang_thai<>'da_huy') THEN 'da_dat_coc'
        WHEN EXISTS(SELECT 1 FROM dat_coc WHERE ma_xe_cu_the=NEW.ma_xe_cu_the AND trang_thai IN ('cho_xac_nhan','da_xac_nhan','da_thanh_toan')) THEN 'da_dat_coc'
        ELSE 'con_ban' END
      WHERE ma_xe_cu_the=NEW.ma_xe_cu_the;
    END IF;
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `don_hang`
--

DROP TABLE IF EXISTS `don_hang`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `don_hang` (
  `ma_don_hang` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_tai_khoan` bigint(20) unsigned NOT NULL,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `ma_xe_cu_the` bigint(20) unsigned NOT NULL,
  `ma_cua_hang` bigint(20) unsigned DEFAULT NULL,
  `ma_dat_coc` bigint(20) unsigned DEFAULT NULL,
  `so_luong` int(10) unsigned NOT NULL DEFAULT 1,
  `don_gia` decimal(15,2) NOT NULL,
  `tong_tien` decimal(15,2) NOT NULL,
  `dia_chi_nhan_xe` varchar(255) DEFAULT NULL,
  `trang_thai` enum('cho_xac_nhan','da_xac_nhan','dang_xu_ly','hoan_thanh','da_huy') NOT NULL DEFAULT 'cho_xac_nhan',
  `ngay_dat` datetime NOT NULL DEFAULT current_timestamp(),
  `hinh_thuc_thanh_toan` enum('mot_lan','tra_gop') NOT NULL DEFAULT 'mot_lan',
  `tong_so_ky` int(10) unsigned DEFAULT NULL,
  `ty_le_tra_truoc` decimal(5,2) DEFAULT NULL,
  `ngay_ky_hop_dong` datetime DEFAULT NULL,
  `ngay_ban_giao` datetime DEFAULT NULL,
  `trang_thai_ban_giao` enum('chua_ban_giao','da_ban_giao') NOT NULL DEFAULT 'chua_ban_giao',
  `ma_xe_don_hieu_luc` bigint(20) unsigned GENERATED ALWAYS AS (case when `trang_thai` <> _utf8mb4'da_huy' then `ma_xe_cu_the` else NULL end) STORED,
  PRIMARY KEY (`ma_don_hang`),
  UNIQUE KEY `uq_don_xe_hieu_luc` (`ma_xe_don_hieu_luc`),
  UNIQUE KEY `ma_dat_coc` (`ma_dat_coc`),
  KEY `idx_don_ma_xe_cu_the` (`ma_xe_cu_the`),
  KEY `fk_don_tai_khoan` (`ma_tai_khoan`),
  KEY `fk_don_xe` (`ma_xe`),
  KEY `idx_don_cua_hang` (`ma_cua_hang`),
  CONSTRAINT `fk_don_coc` FOREIGN KEY (`ma_dat_coc`) REFERENCES `dat_coc` (`ma_dat_coc`),
  CONSTRAINT `fk_don_cua_hang` FOREIGN KEY (`ma_cua_hang`) REFERENCES `cua_hang` (`ma_cua_hang`),
  CONSTRAINT `fk_don_tai_khoan` FOREIGN KEY (`ma_tai_khoan`) REFERENCES `tai_khoan` (`ma_tai_khoan`),
  CONSTRAINT `fk_don_xe` FOREIGN KEY (`ma_xe`) REFERENCES `xe_may` (`ma_xe`),
  CONSTRAINT `fk_don_xe_cu_the` FOREIGN KEY (`ma_xe_cu_the`) REFERENCES `xe_cu_the` (`ma_xe_cu_the`),
  CONSTRAINT `ck_don_gia` CHECK (`don_gia` >= 0 and `tong_tien` >= 0),
  CONSTRAINT `ck_don_so_luong` CHECK (`so_luong` > 0),
  CONSTRAINT `ck_hinh_thuc_tra_gop` CHECK (`hinh_thuc_thanh_toan` = _utf8mb4'mot_lan' and `tong_so_ky` is null or `hinh_thuc_thanh_toan` = _utf8mb4'tra_gop' and `tong_so_ky` >= 1)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `don_hang`
--

LOCK TABLES `don_hang` WRITE;
/*!40000 ALTER TABLE `don_hang` DISABLE KEYS */;
INSERT INTO `don_hang` VALUES (2,4,3,2,1,NULL,1,18000000.00,18000000.00,'Ha Noi','hoan_thanh','2026-10-15 14:27:31','mot_lan',NULL,NULL,NULL,NULL,'chua_ban_giao',2),(3,4,5,4,1,NULL,1,29000000.00,29000000.00,'Ha Noi - TEST DON HANG','da_huy','2026-10-16 01:53:12','mot_lan',NULL,NULL,NULL,NULL,'chua_ban_giao',NULL),(4,4,6,5,1,NULL,1,28000000.00,28000000.00,'Ha Noi - TEST HOAN THANH','hoan_thanh','2026-10-16 02:05:41','mot_lan',NULL,NULL,NULL,NULL,'chua_ban_giao',5);
/*!40000 ALTER TABLE `don_hang` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_kiem_tra_don_hang` BEFORE INSERT ON `don_hang` FOR EACH ROW BEGIN
    DECLARE v_ma_xe BIGINT UNSIGNED;
    DECLARE v_ma_khach BIGINT UNSIGNED;
    DECLARE v_ma_xe_coc BIGINT UNSIGNED;
    DECLARE v_gia_coc DECIMAL(15,2);

    SELECT ma_xe INTO v_ma_xe
    FROM xe_cu_the
    WHERE ma_xe_cu_the = NEW.ma_xe_cu_the;

    IF v_ma_xe IS NULL OR NEW.ma_xe <> v_ma_xe THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Ma xe khong khop voi xe cu the';
    END IF;

    IF NEW.so_luong <> 1 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Moi don hang chi duoc mua 1 xe';
    END IF;

    IF NEW.ma_dat_coc IS NOT NULL THEN

        SELECT ma_tai_khoan, ma_xe_cu_the, gia_xe_khi_coc
        INTO v_ma_khach, v_ma_xe_coc, v_gia_coc
        FROM dat_coc
        WHERE ma_dat_coc = NEW.ma_dat_coc;

        IF v_ma_khach IS NULL
           OR NEW.ma_tai_khoan <> v_ma_khach
           OR NEW.ma_xe_cu_the <> v_ma_xe_coc THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Don hang va dat coc khong khop';
        END IF;

        IF v_gia_coc IS NULL
           OR NEW.don_gia <> v_gia_coc THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Gia don hang phai bang gia da dat coc';
        END IF;

    END IF;

    IF NEW.don_gia IS NULL
       OR NEW.don_gia <= 0
       OR NEW.tong_tien <> ROUND(NEW.don_gia * NEW.so_luong, 2) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Tong tien don hang khong hop le';
    END IF;

END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8 */ ;
/*!50003 SET character_set_results = utf8 */ ;
/*!50003 SET collation_connection  = utf8_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `v2_don_guard_insert` BEFORE INSERT ON `don_hang` FOR EACH ROW BEGIN
  DECLARE v_status VARCHAR(30);
  DECLARE v_xe BIGINT UNSIGNED;
  DECLARE v_coc BIGINT UNSIGNED;
  DECLARE v_coc_status VARCHAR(30);
  SELECT ma_xe, trang_thai INTO v_xe, v_status
  FROM xe_cu_the WHERE ma_xe_cu_the=NEW.ma_xe_cu_the FOR UPDATE;
  IF v_xe IS NULL OR v_xe<>NEW.ma_xe THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Xe trong don khong hop le';
  END IF;
  IF NEW.trang_thai<>'da_huy' THEN
    IF v_status='da_ban' THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Xe da ban';
    END IF;
    IF NEW.ma_dat_coc IS NULL THEN
      IF v_status<>'con_ban' OR EXISTS(
        SELECT 1 FROM dat_coc WHERE ma_xe_cu_the=NEW.ma_xe_cu_the
          AND trang_thai IN ('cho_xac_nhan','da_xac_nhan','da_thanh_toan')) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Xe dang duoc giu, khong the mua truc tiep';
      END IF;
    ELSE
      SET v_coc=NULL; SET v_coc_status=NULL;
      SELECT ma_dat_coc, trang_thai INTO v_coc,v_coc_status
      FROM dat_coc WHERE ma_dat_coc=NEW.ma_dat_coc;
      IF v_coc IS NULL OR v_coc_status NOT IN ('cho_xac_nhan','da_xac_nhan','da_thanh_toan') THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Phieu coc khong con hieu luc';
      END IF;
      IF v_status<>'da_dat_coc' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Trang thai xe khong khop phieu coc';
      END IF;
    END IF;
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8 */ ;
/*!50003 SET character_set_results = utf8 */ ;
/*!50003 SET collation_connection  = utf8_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_don_tu_gan_cua_hang_insert` BEFORE INSERT ON `don_hang` FOR EACH ROW BEGIN
  DECLARE v_ch BIGINT UNSIGNED;
  SET v_ch = (SELECT ma_cua_hang FROM xe_cu_the WHERE ma_xe_cu_the=NEW.ma_xe_cu_the);
  IF v_ch IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Xe chua thuoc cua hang';
  END IF;
  SET NEW.ma_cua_hang=v_ch;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8 */ ;
/*!50003 SET character_set_results = utf8 */ ;
/*!50003 SET collation_connection  = utf8_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `v2_don_sync_insert` AFTER INSERT ON `don_hang` FOR EACH ROW BEGIN
  IF NEW.trang_thai='hoan_thanh' THEN
    UPDATE xe_cu_the SET trang_thai='da_ban' WHERE ma_xe_cu_the=NEW.ma_xe_cu_the;
  ELSEIF NEW.trang_thai<>'da_huy' THEN
    UPDATE xe_cu_the SET trang_thai='da_dat_coc' WHERE ma_xe_cu_the=NEW.ma_xe_cu_the;
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_cap_nhat_don_hang` BEFORE UPDATE ON `don_hang` FOR EACH ROW BEGIN
    DECLARE v_ma_xe BIGINT UNSIGNED;
    DECLARE v_ma_khach BIGINT UNSIGNED;
    DECLARE v_ma_xe_coc BIGINT UNSIGNED;
    DECLARE v_gia_coc DECIMAL(15,2);

    IF NOT (NEW.ma_xe_cu_the <=> OLD.ma_xe_cu_the)
       OR NOT (NEW.ma_dat_coc <=> OLD.ma_dat_coc)
       OR NOT (NEW.ma_tai_khoan <=> OLD.ma_tai_khoan) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Khong duoc doi xe khach hang hoac dat coc';
    END IF;

    SELECT ma_xe
    INTO v_ma_xe
    FROM xe_cu_the
    WHERE ma_xe_cu_the = NEW.ma_xe_cu_the;

    IF v_ma_xe IS NULL OR NEW.ma_xe <> v_ma_xe THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Ma xe khong khop voi xe cu the';
    END IF;

    IF NEW.so_luong <> 1 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Moi don hang chi duoc mua 1 xe';
    END IF;

    IF NEW.ma_dat_coc IS NOT NULL THEN

        SELECT ma_tai_khoan, ma_xe_cu_the, gia_xe_khi_coc
        INTO v_ma_khach, v_ma_xe_coc, v_gia_coc
        FROM dat_coc
        WHERE ma_dat_coc = NEW.ma_dat_coc;

        IF v_ma_khach IS NULL
           OR NEW.ma_tai_khoan <> v_ma_khach
           OR NEW.ma_xe_cu_the <> v_ma_xe_coc THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Don hang va dat coc khong khop';
        END IF;

        IF v_gia_coc IS NULL
           OR NEW.don_gia <> v_gia_coc THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Gia don hang phai bang gia da dat coc';
        END IF;

    ELSE

        IF NEW.don_gia <> OLD.don_gia THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Khong duoc thay doi gia don hang';
        END IF;

    END IF;

    IF NEW.don_gia IS NULL
       OR NEW.don_gia <= 0
       OR NEW.tong_tien <> ROUND(NEW.don_gia * NEW.so_luong, 2) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Tong tien don hang khong hop le';
    END IF;

END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8 */ ;
/*!50003 SET character_set_results = utf8 */ ;
/*!50003 SET collation_connection  = utf8_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `v2_don_guard_update` BEFORE UPDATE ON `don_hang` FOR EACH ROW BEGIN
  DECLARE v_status VARCHAR(30);
  SELECT trang_thai INTO v_status FROM xe_cu_the
  WHERE ma_xe_cu_the=OLD.ma_xe_cu_the FOR UPDATE;
  IF OLD.trang_thai='da_huy' AND NEW.trang_thai<>'da_huy' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Don da huy khong duoc mo lai';
  END IF;
  IF OLD.trang_thai='hoan_thanh' AND NEW.trang_thai<>'hoan_thanh' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Don hoan thanh khong duoc huy/mo lai';
  END IF;
  IF NEW.trang_thai='hoan_thanh' AND OLD.trang_thai<>'hoan_thanh' AND v_status='con_ban' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Trang thai xe chua duoc giu';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8 */ ;
/*!50003 SET character_set_results = utf8 */ ;
/*!50003 SET collation_connection  = utf8_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_don_tu_gan_cua_hang_update` BEFORE UPDATE ON `don_hang` FOR EACH ROW BEGIN
  IF NOT (NEW.ma_cua_hang <=> OLD.ma_cua_hang) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Khong duoc doi cua hang cua don hang';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8 */ ;
/*!50003 SET character_set_results = utf8 */ ;
/*!50003 SET collation_connection  = utf8_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `v2_don_sync_update` AFTER UPDATE ON `don_hang` FOR EACH ROW BEGIN
  IF NEW.trang_thai<>OLD.trang_thai THEN
    IF NEW.trang_thai='hoan_thanh' THEN
      UPDATE xe_cu_the SET trang_thai='da_ban' WHERE ma_xe_cu_the=NEW.ma_xe_cu_the;
    ELSEIF NEW.trang_thai='da_huy' THEN
      UPDATE xe_cu_the SET trang_thai=CASE
        WHEN EXISTS(SELECT 1 FROM dat_coc WHERE ma_xe_cu_the=NEW.ma_xe_cu_the AND trang_thai IN ('cho_xac_nhan','da_xac_nhan','da_thanh_toan')) THEN 'da_dat_coc'
        ELSE 'con_ban' END
      WHERE ma_xe_cu_the=NEW.ma_xe_cu_the;
    END IF;
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `dong_xe`
--

DROP TABLE IF EXISTS `dong_xe`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `dong_xe` (
  `ma_dong` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_hang` bigint(20) unsigned NOT NULL,
  `ten_dong` varchar(120) NOT NULL,
  `phan_khuc` varchar(60) DEFAULT NULL,
  `mo_ta` text DEFAULT NULL,
  PRIMARY KEY (`ma_dong`),
  UNIQUE KEY `uq_dong_hang` (`ma_hang`,`ten_dong`),
  CONSTRAINT `fk_dong_xe_hang` FOREIGN KEY (`ma_hang`) REFERENCES `hang_xe` (`ma_hang`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `dong_xe`
--

LOCK TABLES `dong_xe` WRITE;
/*!40000 ALTER TABLE `dong_xe` DISABLE KEYS */;
INSERT INTO `dong_xe` VALUES (3,3,'Wave Alpha','Xe số','Dòng xe số phổ thông quốc dân bền bỉ.'),(4,3,'Vision','Xe tay ga','Xe tay ga đô thị gọn nhẹ, thanh lịch.'),(5,4,'Janus','Xe tay ga','Xe tay ga thời trang trẻ trung cho phái đẹp.'),(6,5,'Feliz','Xe điện','Xe máy điện đô thị cốp rộng, chống nước IP67.'),(7,3,'SH','Xe tay ga','Dòng xe tay ga cao cấp phong cách châu Âu.'),(8,3,'Air Blade','Xe tay ga','Xe tay ga thể thao trung cấp năng động.'),(9,4,'NVX','Xe tay ga','Maxi-scooter thể thao trang bị ABS & VVA.'),(10,4,'Exciter','Xe côn tay','Mẫu xe côn tay thể thao 155cc mạnh mẽ.'),(11,5,'Klara S','Xe điện','Xe máy điện cao cấp phong cách Ý.');
/*!40000 ALTER TABLE `dong_xe` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `hang_xe`
--

DROP TABLE IF EXISTS `hang_xe`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `hang_xe` (
  `ma_hang` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ten_hang` varchar(120) NOT NULL,
  `quoc_gia` varchar(100) DEFAULT NULL,
  `logo` varchar(500) DEFAULT NULL,
  `mo_ta` text DEFAULT NULL,
  PRIMARY KEY (`ma_hang`),
  UNIQUE KEY `ten_hang` (`ten_hang`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `hang_xe`
--

LOCK TABLES `hang_xe` WRITE;
/*!40000 ALTER TABLE `hang_xe` DISABLE KEYS */;
INSERT INTO `hang_xe` VALUES (3,'Honda','Nhật Bản',NULL,'Thương hiệu xe máy bền bỉ và tiết kiệm nhiên liệu hàng đầu.'),(4,'Yamaha','Nhật Bản',NULL,'Thiết kế thể thao, động cơ BlueCore & VVA mạnh mẽ.'),(5,'VinFast','Việt Nam',NULL,'Xe máy điện thông minh, pin LFP an toàn và thân thiện môi trường.');
/*!40000 ALTER TABLE `hang_xe` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `hinh_anh_xe`
--

DROP TABLE IF EXISTS `hinh_anh_xe`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `hinh_anh_xe` (
  `ma_anh` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `duong_dan_anh` varchar(500) NOT NULL,
  `anh_dai_dien` tinyint(1) NOT NULL DEFAULT 0,
  `thu_tu` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`ma_anh`),
  KEY `fk_anh_xe` (`ma_xe`),
  CONSTRAINT `fk_anh_xe` FOREIGN KEY (`ma_xe`) REFERENCES `xe_may` (`ma_xe`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `hinh_anh_xe`
--

LOCK TABLES `hinh_anh_xe` WRITE;
/*!40000 ALTER TABLE `hinh_anh_xe` DISABLE KEYS */;
INSERT INTO `hinh_anh_xe` VALUES (1,4,'/assets/images/bikes/vision-2026.jpg',1,0),(2,4,'/assets/images/bikes/sh-160i.jpg',0,1),(3,7,'/assets/images/bikes/vision-2026.jpg',1,0),(4,8,'/assets/images/bikes/sh-160i.jpg',1,0),(5,9,'/assets/images/bikes/air-blade-160.jpg',1,0),(6,3,'/assets/images/bikes/wave-alpha.jpg',1,0),(7,10,'/assets/images/bikes/yamaha-nvx.jpg',1,0),(8,5,'/assets/images/bikes/yamaha-janus.jpg',1,0),(9,11,'/assets/images/bikes/yamaha-exciter.jpg',1,0),(10,12,'/assets/images/bikes/vinfast-klara.jpg',1,0),(11,6,'/assets/images/bikes/vinfast-feliz.jpg',1,0);
/*!40000 ALTER TABLE `hinh_anh_xe` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `hoi_thoai`
--

DROP TABLE IF EXISTS `hoi_thoai`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `hoi_thoai` (
  `ma_hoi_thoai` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_tai_khoan` bigint(20) unsigned NOT NULL,
  `trang_thai` enum('dang_mo','da_dong') NOT NULL DEFAULT 'dang_mo',
  `ngay_tao` datetime NOT NULL DEFAULT current_timestamp(),
  `ngay_cap_nhat` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`ma_hoi_thoai`),
  KEY `fk_hoi_thoai_tai_khoan` (`ma_tai_khoan`),
  CONSTRAINT `fk_hoi_thoai_tai_khoan` FOREIGN KEY (`ma_tai_khoan`) REFERENCES `tai_khoan` (`ma_tai_khoan`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `hoi_thoai`
--

LOCK TABLES `hoi_thoai` WRITE;
/*!40000 ALTER TABLE `hoi_thoai` DISABLE KEYS */;
/*!40000 ALTER TABLE `hoi_thoai` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `hop_dong_tra_gop`
--

DROP TABLE IF EXISTS `hop_dong_tra_gop`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `hop_dong_tra_gop` (
  `ma_hop_dong` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_don_hang` bigint(20) unsigned NOT NULL,
  `so_hop_dong` varchar(50) NOT NULL,
  `so_tien_tra_truoc` decimal(15,2) NOT NULL,
  `so_tien_con_lai` decimal(15,2) NOT NULL,
  `tong_so_ky` int(10) unsigned NOT NULL,
  `ngay_ky` date DEFAULT NULL,
  `trang_thai` enum('cho_ky','dang_hieu_luc','da_tat_toan','da_huy') NOT NULL DEFAULT 'cho_ky',
  `ghi_chu` text DEFAULT NULL,
  `ngay_tao` datetime NOT NULL DEFAULT current_timestamp(),
  `lai_suat_nam` decimal(5,2) NOT NULL DEFAULT 8.00,
  `phuong_phap_tinh_lai` enum('du_no_giam_dan') NOT NULL DEFAULT 'du_no_giam_dan',
  PRIMARY KEY (`ma_hop_dong`),
  UNIQUE KEY `ma_don_hang` (`ma_don_hang`),
  UNIQUE KEY `so_hop_dong` (`so_hop_dong`),
  UNIQUE KEY `uq_hop_dong_don_hang` (`ma_hop_dong`,`ma_don_hang`),
  CONSTRAINT `fk_hop_dong_don_hang` FOREIGN KEY (`ma_don_hang`) REFERENCES `don_hang` (`ma_don_hang`),
  CONSTRAINT `chk_lai_suat_8` CHECK (`lai_suat_nam` = 8.00),
  CONSTRAINT `ck_hop_dong_so_ky` CHECK (`tong_so_ky` >= 1),
  CONSTRAINT `ck_hop_dong_so_tien` CHECK (`so_tien_tra_truoc` >= 0 and `so_tien_con_lai` >= 0),
  CONSTRAINT `ck_lai_suat_8` CHECK (`lai_suat_nam` = 8.00)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `hop_dong_tra_gop`
--

LOCK TABLES `hop_dong_tra_gop` WRITE;
/*!40000 ALTER TABLE `hop_dong_tra_gop` DISABLE KEYS */;
/*!40000 ALTER TABLE `hop_dong_tra_gop` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'IGNORE_SPACE,NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER trg_kiem_tra_hop_dong_insert BEFORE INSERT ON hop_dong_tra_gop FOR EACH ROW
    BEGIN
      DECLARE v_tong_tien DECIMAL(15,2) DEFAULT NULL;
      DECLARE v_tong_so_ky INT UNSIGNED DEFAULT NULL;
      DECLARE v_hinh_thuc VARCHAR(20) DEFAULT NULL;
      DECLARE v_ty_le DECIMAL(5,2) DEFAULT 10.00;
      DECLARE v_tra_truoc DECIMAL(15,2) DEFAULT 0.00;

      SELECT tong_tien, tong_so_ky, hinh_thuc_thanh_toan, COALESCE(ty_le_tra_truoc, 10.00)
      INTO v_tong_tien, v_tong_so_ky, v_hinh_thuc, v_ty_le
      FROM don_hang
      WHERE ma_don_hang = NEW.ma_don_hang;

      SET v_tra_truoc = ROUND(v_tong_tien * v_ty_le / 100, 0);

      IF v_tong_tien IS NULL
         OR v_hinh_thuc <> 'tra_gop'
         OR v_ty_le < 10 OR v_ty_le > 50
         OR NOT (NEW.tong_so_ky <=> v_tong_so_ky)
         OR NEW.so_tien_tra_truoc <> v_tra_truoc
         OR NEW.so_tien_con_lai <> (v_tong_tien - v_tra_truoc)
         OR NEW.lai_suat_nam <> 8.00 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Hop dong tra gop khong dung quy dinh 10-50%, 8% hoac so ky';
      END IF;
    END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'IGNORE_SPACE,NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER trg_kiem_tra_hop_dong_update BEFORE UPDATE ON hop_dong_tra_gop FOR EACH ROW
    BEGIN
      DECLARE v_tong_tien DECIMAL(15,2) DEFAULT NULL;
      DECLARE v_tong_so_ky INT UNSIGNED DEFAULT NULL;
      DECLARE v_hinh_thuc VARCHAR(20) DEFAULT NULL;
      DECLARE v_ty_le DECIMAL(5,2) DEFAULT 10.00;
      DECLARE v_tra_truoc DECIMAL(15,2) DEFAULT 0.00;

      IF NEW.ma_don_hang <> OLD.ma_don_hang THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Khong duoc doi don hang cua hop dong';
      END IF;

      SELECT tong_tien, tong_so_ky, hinh_thuc_thanh_toan, COALESCE(ty_le_tra_truoc, 10.00)
      INTO v_tong_tien, v_tong_so_ky, v_hinh_thuc, v_ty_le
      FROM don_hang
      WHERE ma_don_hang = NEW.ma_don_hang;

      SET v_tra_truoc = ROUND(v_tong_tien * v_ty_le / 100, 0);

      IF v_tong_tien IS NULL
         OR v_hinh_thuc <> 'tra_gop'
         OR v_ty_le < 10 OR v_ty_le > 50
         OR NOT (NEW.tong_so_ky <=> v_tong_so_ky)
         OR NEW.so_tien_tra_truoc <> v_tra_truoc
         OR NEW.so_tien_con_lai <> (v_tong_tien - v_tra_truoc)
         OR NEW.lai_suat_nam <> 8.00 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Hop dong tra gop khong dung quy dinh 10-50%, 8% hoac so ky';
      END IF;
    END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `lich_lai_thu`
--

DROP TABLE IF EXISTS `lich_lai_thu`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `lich_lai_thu` (
  `ma_lich` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_tai_khoan` bigint(20) unsigned NOT NULL,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `ngay_lai_thu` date NOT NULL,
  `gio_lai_thu` time NOT NULL,
  `dia_diem` varchar(255) DEFAULT NULL,
  `ghi_chu` text DEFAULT NULL,
  `trang_thai` enum('cho_xac_nhan','da_xac_nhan','hoan_thanh','da_huy') NOT NULL DEFAULT 'cho_xac_nhan',
  `ngay_tao` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma_lich`),
  KEY `fk_lai_thu_tai_khoan` (`ma_tai_khoan`),
  KEY `fk_lai_thu_xe` (`ma_xe`),
  CONSTRAINT `fk_lai_thu_tai_khoan` FOREIGN KEY (`ma_tai_khoan`) REFERENCES `tai_khoan` (`ma_tai_khoan`),
  CONSTRAINT `fk_lai_thu_xe` FOREIGN KEY (`ma_xe`) REFERENCES `xe_may` (`ma_xe`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lich_lai_thu`
--

LOCK TABLES `lich_lai_thu` WRITE;
/*!40000 ALTER TABLE `lich_lai_thu` DISABLE KEYS */;
/*!40000 ALTER TABLE `lich_lai_thu` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lich_tra_gop`
--

DROP TABLE IF EXISTS `lich_tra_gop`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `lich_tra_gop` (
  `ma_ky` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_don_hang` bigint(20) unsigned NOT NULL,
  `ma_hop_dong` bigint(20) unsigned NOT NULL,
  `so_ky` int(10) unsigned NOT NULL,
  `tien_goc` decimal(15,2) NOT NULL,
  `tien_lai` decimal(15,2) NOT NULL,
  `so_tien_phai_tra` decimal(15,2) NOT NULL,
  `du_no_con_lai` decimal(15,2) NOT NULL,
  `han_thanh_toan` date NOT NULL,
  `trang_thai` enum('chua_thanh_toan','da_thanh_toan','qua_han') NOT NULL DEFAULT 'chua_thanh_toan',
  `ngay_tao` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma_ky`),
  UNIQUE KEY `uq_ky_tra_gop` (`ma_don_hang`,`so_ky`),
  UNIQUE KEY `uq_lich_ky_don_hang` (`ma_ky`,`ma_don_hang`),
  KEY `fk_lich_hop_dong_don_hang` (`ma_hop_dong`,`ma_don_hang`),
  CONSTRAINT `fk_lich_hop_dong_don_hang` FOREIGN KEY (`ma_hop_dong`, `ma_don_hang`) REFERENCES `hop_dong_tra_gop` (`ma_hop_dong`, `ma_don_hang`),
  CONSTRAINT `fk_lich_tra_gop_don_hang` FOREIGN KEY (`ma_don_hang`) REFERENCES `don_hang` (`ma_don_hang`),
  CONSTRAINT `fk_lich_tra_gop_hop_dong` FOREIGN KEY (`ma_hop_dong`) REFERENCES `hop_dong_tra_gop` (`ma_hop_dong`),
  CONSTRAINT `ck_lich_tra_gop_so_tien` CHECK (`tien_goc` >= 0 and `tien_lai` >= 0 and `du_no_con_lai` >= 0 and `so_tien_phai_tra` = `tien_goc` + `tien_lai`),
  CONSTRAINT `ck_so_ky_tra_gop` CHECK (`so_ky` >= 1),
  CONSTRAINT `ck_tien_tra_gop` CHECK (`so_tien_phai_tra` > 0)
) ENGINE=InnoDB AUTO_INCREMENT=25 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lich_tra_gop`
--

LOCK TABLES `lich_tra_gop` WRITE;
/*!40000 ALTER TABLE `lich_tra_gop` DISABLE KEYS */;
/*!40000 ALTER TABLE `lich_tra_gop` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tai_khoan`
--

DROP TABLE IF EXISTS `tai_khoan`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `tai_khoan` (
  `ma_tai_khoan` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_vai_tro` bigint(20) unsigned NOT NULL,
  `ma_cua_hang` bigint(20) unsigned DEFAULT NULL,
  `ho_ten` varchar(120) NOT NULL,
  `email` varchar(190) NOT NULL,
  `so_dien_thoai` varchar(20) DEFAULT NULL,
  `mat_khau_ma_hoa` varchar(255) NOT NULL,
  `dia_chi` varchar(255) DEFAULT NULL,
  `trang_thai` enum('hoat_dong','bi_khoa') NOT NULL DEFAULT 'hoat_dong',
  `ngay_tao` datetime NOT NULL DEFAULT current_timestamp(),
  `ngay_cap_nhat` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`ma_tai_khoan`),
  UNIQUE KEY `email` (`email`),
  KEY `fk_tai_khoan_vai_tro` (`ma_vai_tro`),
  CONSTRAINT `fk_tai_khoan_vai_tro` FOREIGN KEY (`ma_vai_tro`) REFERENCES `vai_tro` (`ma_vai_tro`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tai_khoan`
--

LOCK TABLES `tai_khoan` WRITE;
/*!40000 ALTER TABLE `tai_khoan` DISABLE KEYS */;
INSERT INTO `tai_khoan` VALUES (3,3,'Admin Hà Nội','admin@gmail.com','0987654321','$2b$12$e7VHBySlrN.2oWdi1On5tuAQvr7FjcOtEu3C.BXWJNlhuuDZW2ivq',NULL,'hoat_dong','2026-10-15 14:22:57','2026-12-01 08:56:11'),(4,4,'Nkzy','khach.test@gmail.com','0900000001','$2b$12$W4gyx4NB1LsGOl87LWKWnuy57slopWIU47qOYXUfB5iaA3pa9dhSO',NULL,'hoat_dong','2026-10-15 14:24:21','2026-12-01 08:56:11'),(5,4,'Nguyễn Khánh Vy','khach@gmail.com','0912345678','$2b$12$W4gyx4NB1LsGOl87LWKWnuy57slopWIU47qOYXUfB5iaA3pa9dhSO','128 Cầu Giấy, Hà Nội','hoat_dong','2026-10-15 14:24:47','2026-12-01 08:56:11'),(6,3,'Admin TP.HCM','admin.test@gmail.com','0900000099','$2b$12$e7VHBySlrN.2oWdi1On5tuAQvr7FjcOtEu3C.BXWJNlhuuDZW2ivq','Ha Noi','hoat_dong','2026-10-15 15:47:57','2026-12-01 08:56:11');
/*!40000 ALTER TABLE `tai_khoan` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8 */ ;
/*!50003 SET character_set_results = utf8 */ ;
/*!50003 SET collation_connection  = utf8_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_admin_khong_ha_quyen` BEFORE UPDATE ON `tai_khoan` FOR EACH ROW BEGIN
  IF EXISTS (SELECT 1 FROM cua_hang WHERE ma_admin=OLD.ma_tai_khoan)
     AND (NEW.ma_vai_tro<>OLD.ma_vai_tro OR NEW.trang_thai<>'hoat_dong') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Phai chuyen Admin phu trach truoc khi khoa/doi vai tro';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `thanh_toan`
--

DROP TABLE IF EXISTS `thanh_toan`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `thanh_toan` (
  `ma_thanh_toan` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_don_hang` bigint(20) unsigned DEFAULT NULL,
  `ma_ky` bigint(20) unsigned DEFAULT NULL,
  `ma_dat_coc` bigint(20) unsigned DEFAULT NULL,
  `so_tien` decimal(15,2) NOT NULL,
  `loai_thanh_toan` enum('thanh_toan_mot_lan','tra_gop','tra_truoc_tra_gop','dat_coc') NOT NULL DEFAULT 'thanh_toan_mot_lan',
  `so_ky` int(10) unsigned DEFAULT NULL,
  `han_thanh_toan` date DEFAULT NULL,
  `ghi_chu` text DEFAULT NULL,
  `phuong_thuc` enum('chuyen_khoan','tien_mat','cong_thanh_toan') NOT NULL,
  `ma_giao_dich` varchar(150) DEFAULT NULL,
  `trang_thai` enum('cho_thanh_toan','thanh_cong','that_bai','da_hoan_tien') NOT NULL DEFAULT 'cho_thanh_toan',
  `ngay_thanh_toan` datetime DEFAULT NULL,
  `ngay_tao` datetime NOT NULL DEFAULT current_timestamp(),
  `tien_goc_thanh_toan` decimal(15,2) DEFAULT NULL,
  `tien_lai_thanh_toan` decimal(15,2) DEFAULT NULL,
  `ma_ky_da_thanh_toan` bigint(20) unsigned GENERATED ALWAYS AS (case when `loai_thanh_toan` = _utf8mb4'tra_gop' and `trang_thai` = _utf8mb4'thanh_cong' then `ma_ky` else NULL end) STORED,
  `ma_don_mot_lan_dang_xu_ly` bigint(20) unsigned GENERATED ALWAYS AS (case when `loai_thanh_toan` = _utf8mb4'thanh_toan_mot_lan' and `trang_thai` in (_utf8mb4'cho_thanh_toan',_utf8mb4'thanh_cong') then `ma_don_hang` else NULL end) STORED,
  `ma_ky_tra_gop_dang_xu_ly` bigint(20) unsigned GENERATED ALWAYS AS (case when `loai_thanh_toan` = _utf8mb4'tra_gop' and `trang_thai` in (_utf8mb4'cho_thanh_toan',_utf8mb4'thanh_cong') then `ma_ky` else NULL end) STORED,
  PRIMARY KEY (`ma_thanh_toan`),
  UNIQUE KEY `ma_giao_dich` (`ma_giao_dich`),
  UNIQUE KEY `uq_mot_lan_thanh_toan_thanh_cong` (`ma_ky_da_thanh_toan`),
  UNIQUE KEY `uq_don_mot_lan_dang_xu_ly` (`ma_don_mot_lan_dang_xu_ly`),
  UNIQUE KEY `uq_ky_tra_gop_dang_xu_ly` (`ma_ky_tra_gop_dang_xu_ly`),
  KEY `fk_thanh_toan_don` (`ma_don_hang`),
  KEY `fk_thanh_toan_coc` (`ma_dat_coc`),
  KEY `fk_thanh_toan_ky_don_hang` (`ma_ky`,`ma_don_hang`),
  CONSTRAINT `fk_thanh_toan_coc` FOREIGN KEY (`ma_dat_coc`) REFERENCES `dat_coc` (`ma_dat_coc`),
  CONSTRAINT `fk_thanh_toan_don` FOREIGN KEY (`ma_don_hang`) REFERENCES `don_hang` (`ma_don_hang`),
  CONSTRAINT `fk_thanh_toan_ky` FOREIGN KEY (`ma_ky`) REFERENCES `lich_tra_gop` (`ma_ky`),
  CONSTRAINT `fk_thanh_toan_ky_don_hang` FOREIGN KEY (`ma_ky`, `ma_don_hang`) REFERENCES `lich_tra_gop` (`ma_ky`, `ma_don_hang`),
  CONSTRAINT `ck_doi_tuong_thanh_toan` CHECK (`ma_don_hang` is not null and `ma_dat_coc` is null or `ma_don_hang` is null and `ma_dat_coc` is not null),
  CONSTRAINT `ck_thanh_toan_tra_gop_hop_le` CHECK (`loai_thanh_toan` <> _utf8mb4'tra_gop' or `ma_don_hang` is not null and `ma_ky` is not null and `tien_goc_thanh_toan` is not null and `tien_lai_thanh_toan` is not null and `tien_goc_thanh_toan` >= 0 and `tien_lai_thanh_toan` >= 0 and `so_tien` = `tien_goc_thanh_toan` + `tien_lai_thanh_toan`),
  CONSTRAINT `ck_tien_thanh_toan` CHECK (`so_tien` > 0)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `thanh_toan`
--

LOCK TABLES `thanh_toan` WRITE;
/*!40000 ALTER TABLE `thanh_toan` DISABLE KEYS */;
INSERT INTO `thanh_toan` VALUES (3,2,NULL,NULL,18000000.00,'thanh_toan_mot_lan',NULL,NULL,'Thanh toan thu nghiem Honda Wave Alpha','chuyen_khoan','TEST_WAVE_ALPHA_001','thanh_cong','2026-10-15 14:29:31','2026-10-15 14:29:31',NULL,NULL,NULL,2,NULL);
/*!40000 ALTER TABLE `thanh_toan` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_kiem_tra_thanh_toan_insert` BEFORE INSERT ON `thanh_toan` FOR EACH ROW BEGIN
    DECLARE v_tien_goc DECIMAL(15,2) DEFAULT NULL;
    DECLARE v_tien_lai DECIMAL(15,2) DEFAULT NULL;
    DECLARE v_so_tien DECIMAL(15,2) DEFAULT NULL;
    DECLARE v_da_thanh_toan INT DEFAULT 0;

    IF NEW.loai_thanh_toan = 'tra_gop' THEN

        IF NEW.ma_ky IS NULL OR NEW.ma_don_hang IS NULL THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Thanh toan tra gop phai co ma ky va don hang';
        END IF;

        SELECT tien_goc, tien_lai, so_tien_phai_tra
        INTO v_tien_goc, v_tien_lai, v_so_tien
        FROM lich_tra_gop
        WHERE ma_ky = NEW.ma_ky
          AND ma_don_hang = NEW.ma_don_hang;

        IF v_so_tien IS NULL THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Khong tim thay ky tra gop';
        END IF;

        IF NEW.so_tien <> v_so_tien
           OR NEW.tien_goc_thanh_toan <> v_tien_goc
           OR NEW.tien_lai_thanh_toan <> v_tien_lai THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'So tien thanh toan khong khop lich tra gop';
        END IF;

        IF NEW.trang_thai = 'thanh_cong' THEN

            SELECT COUNT(*)
            INTO v_da_thanh_toan
            FROM thanh_toan
            WHERE ma_ky = NEW.ma_ky
              AND loai_thanh_toan = 'tra_gop'
              AND trang_thai = 'thanh_cong';

            IF v_da_thanh_toan > 0 THEN
                SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Ky tra gop nay da duoc thanh toan';
            END IF;

        END IF;

    END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_thanh_toan_sau_insert` AFTER INSERT ON `thanh_toan` FOR EACH ROW BEGIN
    IF NEW.loai_thanh_toan = 'tra_gop'
       AND NEW.trang_thai = 'thanh_cong' THEN

        UPDATE lich_tra_gop
        SET trang_thai = 'da_thanh_toan'
        WHERE ma_ky = NEW.ma_ky
          AND ma_don_hang = NEW.ma_don_hang;

    END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_kiem_tra_thanh_toan_update` BEFORE UPDATE ON `thanh_toan` FOR EACH ROW BEGIN
    DECLARE v_tien_goc DECIMAL(15,2) DEFAULT NULL;
    DECLARE v_tien_lai DECIMAL(15,2) DEFAULT NULL;
    DECLARE v_so_tien DECIMAL(15,2) DEFAULT NULL;
    DECLARE v_da_thanh_toan INT DEFAULT 0;

    IF OLD.trang_thai = 'thanh_cong' THEN
        IF NOT (NEW.ma_don_hang <=> OLD.ma_don_hang)
           OR NOT (NEW.ma_ky <=> OLD.ma_ky)
           OR NOT (NEW.ma_dat_coc <=> OLD.ma_dat_coc)
           OR NOT (NEW.so_tien <=> OLD.so_tien)
           OR NOT (NEW.tien_goc_thanh_toan <=> OLD.tien_goc_thanh_toan)
           OR NOT (NEW.tien_lai_thanh_toan <=> OLD.tien_lai_thanh_toan)
           OR NOT (NEW.loai_thanh_toan <=> OLD.loai_thanh_toan) THEN

            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Khong duoc sua noi dung thanh toan da thanh cong';
        END IF;
    END IF;

    IF NEW.loai_thanh_toan = 'tra_gop' THEN

        SELECT tien_goc, tien_lai, so_tien_phai_tra
        INTO v_tien_goc, v_tien_lai, v_so_tien
        FROM lich_tra_gop
        WHERE ma_ky = NEW.ma_ky
          AND ma_don_hang = NEW.ma_don_hang;

        IF v_so_tien IS NULL THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Khong tim thay ky tra gop';
        END IF;

        IF NOT (NEW.so_tien <=> v_so_tien)
           OR NOT (NEW.tien_goc_thanh_toan <=> v_tien_goc)
           OR NOT (NEW.tien_lai_thanh_toan <=> v_tien_lai) THEN

            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'So tien thanh toan khong khop lich tra gop';
        END IF;

        IF NEW.trang_thai = 'thanh_cong' THEN

            SELECT COUNT(*)
            INTO v_da_thanh_toan
            FROM thanh_toan
            WHERE ma_ky = NEW.ma_ky
              AND loai_thanh_toan = 'tra_gop'
              AND trang_thai = 'thanh_cong'
              AND ma_thanh_toan <> OLD.ma_thanh_toan;

            IF v_da_thanh_toan > 0 THEN
                SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Ky tra gop da co thanh toan thanh cong';
            END IF;

        END IF;

    END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_thanh_toan_sau_update` AFTER UPDATE ON `thanh_toan` FOR EACH ROW BEGIN
    IF NEW.loai_thanh_toan = 'tra_gop'
       AND NEW.trang_thai = 'thanh_cong'
       AND OLD.trang_thai <> 'thanh_cong' THEN

        UPDATE lich_tra_gop
        SET trang_thai = 'da_thanh_toan'
        WHERE ma_ky = NEW.ma_ky
          AND ma_don_hang = NEW.ma_don_hang;

    END IF;

    IF NEW.loai_thanh_toan = 'tra_gop'
       AND NEW.trang_thai = 'da_hoan_tien'
       AND OLD.trang_thai = 'thanh_cong' THEN

        UPDATE lich_tra_gop
        SET trang_thai = 'chua_thanh_toan'
        WHERE ma_ky = NEW.ma_ky
          AND ma_don_hang = NEW.ma_don_hang;

    END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `thong_bao`
--

DROP TABLE IF EXISTS `thong_bao`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `thong_bao` (
  `ma_thong_bao` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_tai_khoan` bigint(20) unsigned NOT NULL,
  `tieu_de` varchar(200) NOT NULL,
  `noi_dung` text NOT NULL,
  `da_doc` tinyint(1) NOT NULL DEFAULT 0,
  `ngay_tao` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma_thong_bao`),
  KEY `fk_thong_bao_tai_khoan` (`ma_tai_khoan`),
  CONSTRAINT `fk_thong_bao_tai_khoan` FOREIGN KEY (`ma_tai_khoan`) REFERENCES `tai_khoan` (`ma_tai_khoan`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `thong_bao`
--

LOCK TABLES `thong_bao` WRITE;
/*!40000 ALTER TABLE `thong_bao` DISABLE KEYS */;
/*!40000 ALTER TABLE `thong_bao` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tin_nhan`
--

DROP TABLE IF EXISTS `tin_nhan`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `tin_nhan` (
  `ma_tin_nhan` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_tai_khoan` bigint(20) unsigned DEFAULT NULL,
  `ma_nguoi_gui` bigint(20) unsigned DEFAULT NULL,
  `ma_nguoi_nhan` bigint(20) unsigned DEFAULT NULL,
  `ma_hoi_thoai` bigint(20) unsigned DEFAULT NULL,
  `tieu_de` varchar(200) DEFAULT NULL,
  `noi_dung` text NOT NULL,
  `trang_thai` enum('moi','dang_xu_ly','da_phan_hoi') NOT NULL DEFAULT 'moi',
  `ngay_gui` datetime NOT NULL DEFAULT current_timestamp(),
  `da_doc` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`ma_tin_nhan`),
  KEY `fk_lien_he_tai_khoan` (`ma_tai_khoan`),
  KEY `fk_tin_nhan_nguoi_gui` (`ma_nguoi_gui`),
  KEY `fk_tin_nhan_nguoi_nhan` (`ma_nguoi_nhan`),
  KEY `fk_tin_nhan_hoi_thoai` (`ma_hoi_thoai`),
  CONSTRAINT `fk_lien_he_tai_khoan` FOREIGN KEY (`ma_tai_khoan`) REFERENCES `tai_khoan` (`ma_tai_khoan`),
  CONSTRAINT `fk_tin_nhan_hoi_thoai` FOREIGN KEY (`ma_hoi_thoai`) REFERENCES `hoi_thoai` (`ma_hoi_thoai`),
  CONSTRAINT `fk_tin_nhan_nguoi_gui` FOREIGN KEY (`ma_nguoi_gui`) REFERENCES `tai_khoan` (`ma_tai_khoan`),
  CONSTRAINT `fk_tin_nhan_nguoi_nhan` FOREIGN KEY (`ma_nguoi_nhan`) REFERENCES `tai_khoan` (`ma_tai_khoan`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tin_nhan`
--

LOCK TABLES `tin_nhan` WRITE;
/*!40000 ALTER TABLE `tin_nhan` DISABLE KEYS */;
/*!40000 ALTER TABLE `tin_nhan` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vai_tro`
--

DROP TABLE IF EXISTS `vai_tro`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `vai_tro` (
  `ma_vai_tro` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ten_vai_tro` varchar(30) NOT NULL,
  `mo_ta` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`ma_vai_tro`),
  UNIQUE KEY `ten_vai_tro` (`ten_vai_tro`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vai_tro`
--

LOCK TABLES `vai_tro` WRITE;
/*!40000 ALTER TABLE `vai_tro` DISABLE KEYS */;
INSERT INTO `vai_tro` VALUES (3,'admin',NULL),(4,'khach_hang',NULL),(5,'nhan_vien','Nhan vien cua hang (nhap kho, anh, CSKH)');
/*!40000 ALTER TABLE `vai_tro` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `xe_cu_the`
--

DROP TABLE IF EXISTS `xe_cu_the`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `xe_cu_the` (
  `ma_xe_cu_the` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `ma_cua_hang` bigint(20) unsigned DEFAULT NULL,
  `so_khung` varchar(17) NOT NULL,
  `so_may` varchar(50) DEFAULT NULL,
  `bien_so` varchar(20) DEFAULT NULL,
  `trang_thai` enum('con_ban','da_dat_coc','da_ban') NOT NULL DEFAULT 'con_ban',
  `ngay_nhap` datetime NOT NULL DEFAULT current_timestamp(),
  `ghi_chu` text DEFAULT NULL,
  PRIMARY KEY (`ma_xe_cu_the`),
  UNIQUE KEY `so_khung` (`so_khung`),
  UNIQUE KEY `bien_so` (`bien_so`),
  UNIQUE KEY `uq_xe_cu_the_so_may` (`so_may`),
  KEY `fk_xe_cu_the_xe` (`ma_xe`),
  KEY `idx_xe_cua_hang` (`ma_cua_hang`),
  CONSTRAINT `fk_xe_cu_the_xe` FOREIGN KEY (`ma_xe`) REFERENCES `xe_may` (`ma_xe`),
  CONSTRAINT `fk_xe_cua_hang` FOREIGN KEY (`ma_cua_hang`) REFERENCES `cua_hang` (`ma_cua_hang`)
) ENGINE=InnoDB AUTO_INCREMENT=47 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `xe_cu_the`
--

LOCK TABLES `xe_cu_the` WRITE;
/*!40000 ALTER TABLE `xe_cu_the` DISABLE KEYS */;
INSERT INTO `xe_cu_the` VALUES (2,3,1,'TESTHONDA00000001','TESTMAYHONDA01',NULL,'da_ban','2026-10-15 14:23:30',NULL),(3,4,1,'TESTHONDA00000002','TESTMAYHONDA02',NULL,'da_dat_coc','2026-10-15 14:23:30',NULL),(4,5,1,'TESTYAMAHA0000001','TESTMAYYAMAHA01',NULL,'con_ban','2026-10-15 14:23:30',NULL),(5,6,1,'TESTVINFAST000001','TESTMAYVINFAST01',NULL,'da_ban','2026-10-15 14:23:30',NULL),(7,3,1,'TESTPAY2026101601',NULL,NULL,'con_ban','2026-10-16 03:20:01','TEST - Kiem thu thanh toan trung - Khong ban thuc te'),(8,4,1,'MVN41083954','ENG4S189990','29M1-83954','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(9,4,1,'MVN41110478','ENG4S190031','29M1-10478','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(10,4,14,'MVN414077908','ENG4S1490160','29M14-77908','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(11,4,14,'MVN414184564','ENG4S1490201','29M14-84564','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(12,7,1,'MVN71042362','ENG7S190440','29M1-42362','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(13,7,1,'MVN71132119','ENG7S190481','29M1-32119','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(14,7,14,'MVN714044825','ENG7S1490560','29M14-44825','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(15,7,14,'MVN714190328','ENG7S1490601','29M14-90328','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(16,8,1,'MVN81054531','ENG8S190740','29M1-54531','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(17,8,1,'MVN81173333','ENG8S190781','29M1-73333','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(18,8,14,'MVN814045323','ENG8S1490820','29M14-45323','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(19,8,14,'MVN814152780','ENG8S1490861','29M14-52780','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(20,9,1,'MVN91064462','ENG9S190990','29M1-64462','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(21,9,1,'MVN91188512','ENG9S191031','29M1-88512','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(22,9,14,'MVN914066470','ENG9S1491080','29M14-66470','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(23,9,14,'MVN914189964','ENG9S1491121','29M14-89964','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(24,3,1,'MVN31034020','ENG3S191250','29M1-34020','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(25,3,14,'MVN314029438','ENG3S1491300','29M14-29438','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(26,3,14,'MVN314111268','ENG3S1491341','29M14-11268','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(27,10,1,'MVN101021598','ENG10S191460','29M1-21598','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(28,10,1,'MVN101198021','ENG10S191501','29M1-98021','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(29,10,14,'MVN1014082566','ENG10S1491550','29M14-82566','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(30,10,14,'MVN1014118309','ENG10S1491581','29M14-18309','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(31,5,1,'MVN51038793','ENG5S191720','29M1-38793','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(32,5,14,'MVN514062294','ENG5S1491770','29M14-62294','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(33,5,14,'MVN514183908','ENG5S1491801','29M14-83908','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(34,11,1,'MVN111071332','ENG11S191930','29M1-71332','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(35,11,1,'MVN111139080','ENG11S191961','29M1-39080','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(36,11,14,'MVN1114033213','ENG11S1492000','29M14-33213','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(37,11,14,'MVN1114160279','ENG11S1492031','29M14-60279','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(38,12,1,'MVN121022576','ENG12S192180','29M1-22576','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(39,12,1,'MVN121184091','ENG12S192231','29M1-84091','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(40,12,14,'MVN1214040035','ENG12S1492280','29M14-40035','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(41,12,14,'MVN1214150823','ENG12S1492311','29M14-50823','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(42,6,1,'MVN61067308','ENG6S192460','29M1-67308','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(43,6,1,'MVN61110693','ENG6S192491','29M1-10693','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(44,6,14,'MVN614082510','ENG6S1492550','29M14-82510','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay'),(45,6,14,'MVN614130157','ENG6S1492581','29M14-30157','con_ban','2026-12-01 08:32:59','Xe mới kiểm định sẵn sàng giao ngay');
/*!40000 ALTER TABLE `xe_cu_the` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8 */ ;
/*!50003 SET character_set_results = utf8 */ ;
/*!50003 SET collation_connection  = utf8_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_xe_khong_chuyen_khi_giao_dich` BEFORE UPDATE ON `xe_cu_the` FOR EACH ROW BEGIN
  IF NOT (NEW.ma_cua_hang <=> OLD.ma_cua_hang) AND (
     OLD.trang_thai<>'con_ban'
     OR EXISTS(SELECT 1 FROM dat_coc WHERE ma_xe_cu_the=OLD.ma_xe_cu_the AND trang_thai IN ('cho_xac_nhan','da_xac_nhan','da_thanh_toan'))
     OR EXISTS(SELECT 1 FROM don_hang WHERE ma_xe_cu_the=OLD.ma_xe_cu_the AND trang_thai<>'da_huy')
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Khong chuyen cua hang khi xe da duoc giu/ban';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `xe_may`
--

DROP TABLE IF EXISTS `xe_may`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `xe_may` (
  `ma_xe` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_dong` bigint(20) unsigned NOT NULL,
  `ten_phien_ban` varchar(120) NOT NULL,
  `loai_xe` enum('xe_xang','xe_dien') DEFAULT NULL,
  `dung_tich_xi_lanh_cc` smallint(5) unsigned DEFAULT NULL,
  `loai_dong_co` varchar(100) DEFAULT NULL,
  `hop_so` varchar(50) DEFAULT NULL,
  `muc_tieu_thu_lit_100km` decimal(5,2) DEFAULT NULL,
  `nam_san_xuat` smallint(5) unsigned DEFAULT NULL,
  `gia_niem_yet` decimal(15,2) NOT NULL,
  `dung_luong_pin_kwh` decimal(7,2) DEFAULT NULL,
  `thoi_gian_sac_gio` decimal(5,2) DEFAULT NULL,
  `quang_duong_km` smallint(5) unsigned DEFAULT NULL,
  `cong_suat_kw` decimal(8,2) DEFAULT NULL,
  `so_cho_ngoi` tinyint(3) unsigned DEFAULT NULL,
  `mau_sac` varchar(100) DEFAULT NULL,
  `so_luong_ton` int(10) unsigned NOT NULL DEFAULT 0,
  `trang_thai` enum('dang_ban','tam_an','ngung_ban') NOT NULL DEFAULT 'dang_ban',
  `mo_ta` text DEFAULT NULL,
  `ngay_tao` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma_xe`),
  KEY `fk_xe_dong` (`ma_dong`),
  CONSTRAINT `fk_xe_dong` FOREIGN KEY (`ma_dong`) REFERENCES `dong_xe` (`ma_dong`),
  CONSTRAINT `ck_gia_xe` CHECK (`gia_niem_yet` >= 0)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `xe_may`
--

LOCK TABLES `xe_may` WRITE;
/*!40000 ALTER TABLE `xe_may` DISABLE KEYS */;
INSERT INTO `xe_may` VALUES (3,3,'Honda Wave Alpha 110 Tiêu chuẩn','xe_xang',109,'4 kỳ, 1 xi-lanh làm mát bằng không khí','4 số tròn',1.72,2026,18000000.00,NULL,NULL,NULL,NULL,2,'Đỏ đen / Trắng / Xanh',0,'dang_ban','Chiếc xe số quốc dân siêu bền bỉ, chi phí bảo dưỡng thấp và tiết kiệm xăng hàng đầu cho nhu cầu đi lại hằng ngày.','2026-10-15 14:23:30'),(4,4,'Honda Vision Tiêu chuẩn 2026','xe_xang',110,'eSP 4 kỳ, 1 xi-lanh, làm mát bằng không khí','Vô cấp CVT',1.85,2026,32500000.00,NULL,NULL,NULL,NULL,2,'Trắng / Đen / Đỏ',0,'dang_ban','Honda Vision Tiêu chuẩn 2026 thiết kế gọn gàng, khung sườn eSAF nhẹ vững, động cơ eSP tiết kiệm nhiên liệu vượt trội chỉ 1.85L/100km.','2026-10-15 14:23:30'),(5,5,'Yamaha Janus Tiêu chuẩn 2026','xe_xang',125,'BlueCore 125cc 4 kỳ','Vô cấp CVT',1.87,2026,29000000.00,NULL,NULL,NULL,NULL,2,'Đen nhám / Trắng / Hồng',0,'dang_ban','Yamaha Janus 125cc trọng lượng nhẹ chỉ 99kg, động cơ BlueCore vận hành êm ái cùng hệ thống ngắt động cơ tạm thời Stop & Start.','2026-10-15 14:23:30'),(6,6,'VinFast Feliz S 2026','xe_dien',NULL,NULL,NULL,NULL,2026,28000000.00,3.50,6.00,198,3.00,2,'Xanh lục bảo / Đen / Bạc',0,'dang_ban','VinFast Feliz S thiết kế thanh lịch phù hợp mọi vóc dáng, cốp rộng 25 lít và quãng đường ấn tượng gần 200km mỗi lần sạc đầy.','2026-10-15 14:23:30'),(7,4,'Honda Vision Cao cấp 2026','xe_xang',110,'eSP 4 kỳ, phun xăng điện tử PGM-FI','Vô cấp CVT',1.85,2026,34200000.00,NULL,NULL,NULL,NULL,2,'Trắng ngọc trai / Xanh đen',0,'dang_ban','Phiên bản Cao cấp trang bị khóa thông minh SmartKey, cổng sạc USB tiện lợi và cụm đèn LED định vị hiện đại.','2026-12-01 08:32:59'),(8,7,'Honda SH 160i Thể thao 2026','xe_xang',157,'eSP+ 4 van làm mát bằng dung dịch','Vô cấp CVT',2.37,2026,92490000.00,NULL,NULL,NULL,NULL,2,'Xám xi măng / Bạc mờ / Đen',0,'dang_ban','Biểu tượng xe tay ga cao cấp với phanh ABS 2 kênh, kiểm soát lực kéo HSTC, kết nối Bluetooth My Honda+ và động cơ eSP+ 4 van uy lực.','2026-12-01 08:32:59'),(9,8,'Honda Air Blade 160 ABS 2026','xe_xang',157,'eSP+ 4 van, PGM-FI','Vô cấp CVT',2.30,2026,56690000.00,NULL,NULL,NULL,NULL,2,'Xanh bạc đen / Đỏ đen',0,'dang_ban','Honda Air Blade 160 mạnh mẽ với phanh ABS bánh trước, đồng hồ LCD toàn phần và hộc chứa đồ dung tích lớn có đèn soi.','2026-12-01 08:32:59'),(10,9,'Yamaha NVX 155 VVA ABS','xe_xang',155,'BlueCore 155cc van biến thiên VVA','Vô cấp CVT',2.19,2026,54500000.00,NULL,NULL,NULL,NULL,2,'Đen nhám / Xám xanh',0,'dang_ban','Maxi-scooter thể thao với công nghệ van biến thiên VVA, phanh ABS, phuộc sau bình dầu và kết nối Y-Connect thông minh.','2026-12-01 08:32:59'),(11,10,'Yamaha Exciter 155 VVA GP','xe_xang',155,'SOHC 4 van làm mát dung dịch, VVA','6 cấp côn tay',2.09,2026,48000000.00,NULL,NULL,NULL,NULL,2,'Xanh GP / Đen vàng',0,'dang_ban','Tiểu R1 đường phố với hộp số 6 cấp, nồi chống trượt Assist & Slipper Clutch và 4 bản đồ đánh lửa tối ưu theo từng cấp số.','2026-12-01 08:32:59'),(12,11,'VinFast Klara S 2026 (Pin LFP)','xe_dien',NULL,NULL,NULL,NULL,2026,35000000.00,3.50,6.00,194,3.00,2,'Xám titan / Xanh rêu / Trắng',0,'dang_ban','VinFast Klara S sử dụng pin LFP thế hệ mới cho tầm di chuyển tới 194km/lần sạc, động cơ Inhub 3000W chuẩn chống nước IP67.','2026-12-01 08:32:59');
/*!40000 ALTER TABLE `xe_may` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `xe_yeu_thich`
--

DROP TABLE IF EXISTS `xe_yeu_thich`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `xe_yeu_thich` (
  `ma_yeu_thich` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_tai_khoan` bigint(20) unsigned NOT NULL,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `ngay_them` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma_yeu_thich`),
  UNIQUE KEY `uq_yeu_thich` (`ma_tai_khoan`,`ma_xe`),
  KEY `fk_yeu_thich_xe` (`ma_xe`),
  CONSTRAINT `fk_yeu_thich_tai_khoan` FOREIGN KEY (`ma_tai_khoan`) REFERENCES `tai_khoan` (`ma_tai_khoan`),
  CONSTRAINT `fk_yeu_thich_xe` FOREIGN KEY (`ma_xe`) REFERENCES `xe_may` (`ma_xe`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `xe_yeu_thich`
--

LOCK TABLES `xe_yeu_thich` WRITE;
/*!40000 ALTER TABLE `xe_yeu_thich` DISABLE KEYS */;
/*!40000 ALTER TABLE `xe_yeu_thich` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 'v2_xe_may_'
--
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
/*!50003 DROP PROCEDURE IF EXISTS `sp_dong_bo_cong_no` */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
DELIMITER ;;
CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_dong_bo_cong_no`(
    IN p_ma_hop_dong BIGINT UNSIGNED
)
BEGIN
    DECLARE v_tong_goc DECIMAL(15,2);
    DECLARE v_goc_da_tra DECIMAL(15,2);
    DECLARE v_lai_da_tra DECIMAL(15,2);

    SELECT so_tien_con_lai
    INTO v_tong_goc
    FROM hop_dong_tra_gop
    WHERE ma_hop_dong = p_ma_hop_dong;

    IF v_tong_goc IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Hop dong khong ton tai';
    END IF;

    SELECT
        COALESCE(SUM(t.tien_goc_thanh_toan), 0),
        COALESCE(SUM(t.tien_lai_thanh_toan), 0)
    INTO
        v_goc_da_tra,
        v_lai_da_tra
    FROM thanh_toan t
    JOIN lich_tra_gop l
        ON t.ma_ky = l.ma_ky
       AND t.ma_don_hang = l.ma_don_hang
    WHERE l.ma_hop_dong = p_ma_hop_dong
      AND t.loai_thanh_toan = 'tra_gop'
      AND t.trang_thai = 'thanh_cong';

    IF v_goc_da_tra > v_tong_goc THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Tong goc da tra vuot qua no goc';
    END IF;

    INSERT INTO cong_no_tra_gop (
        ma_hop_dong,
        tong_goc_phai_tra,
        tong_goc_da_tra,
        tong_lai_da_tra,
        du_no_goc
    )
    VALUES (
        p_ma_hop_dong,
        v_tong_goc,
        v_goc_da_tra,
        v_lai_da_tra,
        v_tong_goc - v_goc_da_tra
    )
    ON DUPLICATE KEY UPDATE
        tong_goc_phai_tra = v_tong_goc,
        tong_goc_da_tra = v_goc_da_tra,
        tong_lai_da_tra = v_lai_da_tra,
        du_no_goc = v_tong_goc - v_goc_da_tra;

END ;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
/*!50003 DROP PROCEDURE IF EXISTS `sp_tao_lich_tra_gop` */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
DELIMITER ;;
CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_tao_lich_tra_gop`(
    IN p_ma_hop_dong BIGINT UNSIGNED
)
BEGIN
    DECLARE v_ma_don_hang BIGINT UNSIGNED;
    DECLARE v_tong_goc DECIMAL(15,2);
    DECLARE v_lai_suat DECIMAL(5,2);
    DECLARE v_so_ky INT UNSIGNED;
    DECLARE v_ngay_ky DATE;

    DECLARE v_ky INT UNSIGNED DEFAULT 1;
    DECLARE v_goc_moi_ky DECIMAL(15,2);
    DECLARE v_tien_goc DECIMAL(15,2);
    DECLARE v_tien_lai DECIMAL(15,2);
    DECLARE v_du_no DECIMAL(15,2);

    DECLARE v_dem INT DEFAULT 0;

    SELECT
        ma_don_hang,
        so_tien_con_lai,
        lai_suat_nam,
        tong_so_ky,
        ngay_ky
    INTO
        v_ma_don_hang,
        v_tong_goc,
        v_lai_suat,
        v_so_ky,
        v_ngay_ky
    FROM hop_dong_tra_gop
    WHERE ma_hop_dong = p_ma_hop_dong;

    IF v_ma_don_hang IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Hop dong khong ton tai';
    END IF;

    IF v_ngay_ky IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Hop dong chua co ngay ky';
    END IF;

    IF v_so_ky IS NULL OR v_so_ky < 1
       OR v_tong_goc IS NULL OR v_tong_goc <= 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Thong tin tra gop khong hop le';
    END IF;

    SELECT COUNT(*)
    INTO v_dem
    FROM lich_tra_gop
    WHERE ma_hop_dong = p_ma_hop_dong;

    IF v_dem > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Hop dong da co lich tra gop';
    END IF;

    SET v_du_no = v_tong_goc;
    SET v_goc_moi_ky = ROUND(v_tong_goc / v_so_ky, 2);

    WHILE v_ky <= v_so_ky DO

        IF v_ky = v_so_ky THEN
            SET v_tien_goc = v_du_no;
        ELSE
            SET v_tien_goc = v_goc_moi_ky;
        END IF;

        SET v_tien_lai =
            ROUND(v_du_no * v_lai_suat / 100 / 12, 2);

        SET v_du_no = v_du_no - v_tien_goc;

        INSERT INTO lich_tra_gop (
            ma_don_hang,
            ma_hop_dong,
            so_ky,
            tien_goc,
            tien_lai,
            so_tien_phai_tra,
            du_no_con_lai,
            han_thanh_toan
        )
        VALUES (
            v_ma_don_hang,
            p_ma_hop_dong,
            v_ky,
            v_tien_goc,
            v_tien_lai,
            v_tien_goc + v_tien_lai,
            v_du_no,
            DATE_ADD(v_ngay_ky, INTERVAL v_ky MONTH)
        );

        SET v_ky = v_ky + 1;

    END WHILE;

END ;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-01 15:56:12

CREATE TABLE IF NOT EXISTS `refresh_tokens` (
  `ma_token` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_tai_khoan` bigint(20) unsigned NOT NULL,
  `token_hash` char(64) NOT NULL,
  `het_han_luc` datetime NOT NULL,
  `da_thu_hoi` tinyint(1) NOT NULL DEFAULT 0,
  `ngay_tao` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma_token`),
  UNIQUE KEY `uq_refresh_token_hash` (`token_hash`),
  KEY `idx_rt_tai_khoan` (`ma_tai_khoan`),
  CONSTRAINT `fk_rt_tai_khoan` FOREIGN KEY (`ma_tai_khoan`) REFERENCES `tai_khoan` (`ma_tai_khoan`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `token_blacklist` (
  `ma_blacklist` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `jti` varchar(64) NOT NULL,
  `het_han_luc` datetime NOT NULL,
  `ngay_tao` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma_blacklist`),
  UNIQUE KEY `uq_blacklist_jti` (`jti`),
  KEY `idx_blacklist_exp` (`het_han_luc`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `khuyen_mai` (
  `ma_khuyen_mai` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_voucher` varchar(40) NOT NULL,
  `ten_chuong_trinh` varchar(150) NOT NULL,
  `loai_giam` enum('phan_tram','so_tien') NOT NULL DEFAULT 'so_tien',
  `gia_tri_giam` decimal(15,2) NOT NULL,
  `giam_toi_da` decimal(15,2) DEFAULT NULL,
  `don_toi_thieu` decimal(15,2) NOT NULL DEFAULT 0.00,
  `so_luot_toi_da` int(10) unsigned DEFAULT NULL,
  `da_su_dung` int(10) unsigned NOT NULL DEFAULT 0,
  `ngay_bat_dau` datetime NOT NULL,
  `ngay_ket_thuc` datetime NOT NULL,
  `trang_thai` enum('hoat_dong','tam_dung') NOT NULL DEFAULT 'hoat_dong',
  `mo_ta` varchar(255) DEFAULT NULL,
  `ngay_tao` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma_khuyen_mai`),
  UNIQUE KEY `uq_khuyen_mai_ma_voucher` (`ma_voucher`),
  KEY `idx_km_status_dates` (`trang_thai`,`ngay_bat_dau`,`ngay_ket_thuc`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `don_hang`
  ADD COLUMN IF NOT EXISTS `ma_khuyen_mai` bigint(20) unsigned DEFAULT NULL AFTER `ma_dat_coc`,
  ADD COLUMN IF NOT EXISTS `ma_voucher` varchar(40) DEFAULT NULL AFTER `ma_khuyen_mai`,
  ADD COLUMN IF NOT EXISTS `so_tien_giam` decimal(15,2) NOT NULL DEFAULT 0.00 AFTER `ma_voucher`,
  ADD KEY IF NOT EXISTS `idx_dh_khuyen_mai` (`ma_khuyen_mai`),
  ADD CONSTRAINT `fk_dh_khuyen_mai` FOREIGN KEY (`ma_khuyen_mai`) REFERENCES `khuyen_mai` (`ma_khuyen_mai`) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS `ho_so_tham_dinh` (
  `ma_ho_so` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_don_hang` bigint(20) unsigned NOT NULL,
  `ma_tai_khoan` bigint(20) unsigned NOT NULL,
  `ho_ten_nguoi_vay` varchar(120) NOT NULL,
  `so_cccd` varchar(20) NOT NULL,
  `so_dien_thoai` varchar(20) NOT NULL,
  `thu_nhap_hang_thang` decimal(15,2) NOT NULL,
  `nghe_nghiep` varchar(120) DEFAULT NULL,
  `noi_lam_viec` varchar(180) DEFAULT NULL,
  `dia_chi_thuong_tru` varchar(255) DEFAULT NULL,
  `anh_cccd_truoc` varchar(500) DEFAULT NULL,
  `anh_cccd_sau` varchar(500) DEFAULT NULL,
  `anh_chung_minh_thu_nhap` varchar(500) DEFAULT NULL,
  `diem_tham_dinh` tinyint(3) unsigned DEFAULT NULL,
  `trang_thai` enum('cho_tham_dinh','dat_dieu_kien','khong_dat','bo_sung') NOT NULL DEFAULT 'cho_tham_dinh',
  `ghi_chu_khach` varchar(500) DEFAULT NULL,
  `ly_do_tham_dinh` varchar(500) DEFAULT NULL,
  `ngay_hen_nhan_xe` date DEFAULT NULL,
  `nguoi_tham_dinh` bigint(20) unsigned DEFAULT NULL,
  `ngay_tham_dinh` datetime DEFAULT NULL,
  `ngay_tao` datetime NOT NULL DEFAULT current_timestamp(),
  `ngay_cap_nhat` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`ma_ho_so`),
  UNIQUE KEY `uq_hstd_don_hang` (`ma_don_hang`),
  KEY `idx_hstd_tai_khoan` (`ma_tai_khoan`),
  KEY `idx_hstd_trang_thai` (`trang_thai`),
  CONSTRAINT `fk_hstd_don_hang` FOREIGN KEY (`ma_don_hang`) REFERENCES `don_hang` (`ma_don_hang`) ON DELETE CASCADE,
  CONSTRAINT `fk_hstd_tai_khoan` FOREIGN KEY (`ma_tai_khoan`) REFERENCES `tai_khoan` (`ma_tai_khoan`),
  CONSTRAINT `fk_hstd_nguoi_duyet` FOREIGN KEY (`nguoi_tham_dinh`) REFERENCES `tai_khoan` (`ma_tai_khoan`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `dat_coc`
  ADD COLUMN IF NOT EXISTS `han_giu_xe` datetime DEFAULT NULL AFTER `ngay_dat`,
  ADD KEY IF NOT EXISTS `idx_coc_han_giu_xe` (`trang_thai`,`han_giu_xe`);

CREATE TABLE IF NOT EXISTS `password_reset_otps` (
  `ma_otp` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_tai_khoan` bigint(20) unsigned NOT NULL,
  `email` varchar(190) NOT NULL,
  `otp_hash` char(64) NOT NULL,
  `so_lan_thu` tinyint(3) unsigned NOT NULL DEFAULT 0,
  `het_han_luc` datetime NOT NULL,
  `da_su_dung` tinyint(1) NOT NULL DEFAULT 0,
  `ngay_tao` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ma_otp`),
  KEY `idx_otp_email_created` (`email`,`ngay_tao`),
  KEY `idx_otp_tai_khoan` (`ma_tai_khoan`),
  CONSTRAINT `fk_otp_tai_khoan` FOREIGN KEY (`ma_tai_khoan`) REFERENCES `tai_khoan` (`ma_tai_khoan`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `don_hang`
  ADD COLUMN IF NOT EXISTS `email_nhan` varchar(190) DEFAULT NULL AFTER `dia_chi_nhan_xe`;

ALTER TABLE `dat_coc`
  ADD COLUMN IF NOT EXISTS `email_nhan` varchar(190) DEFAULT NULL AFTER `ghi_chu`;

ALTER TABLE `thanh_toan`
  ADD COLUMN IF NOT EXISTS `email_nhan` varchar(190) DEFAULT NULL AFTER `ghi_chu`;
