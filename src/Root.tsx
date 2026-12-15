import React from "react";
import { Composition } from "remotion";
import { BlogShortVideo } from "./BlogShortVideo";
import {
  BlogShortVideoPropsSchema,
  FPS,
  calculateTotalFrames,
  type BlogShortVideoProps,
} from "./types";

const PETCARE84_DEFAULT: BlogShortVideoProps = {
  jobId: "preview-petcare84",
  brand: "petcare84",
  categoryLabel: "CHĂM SÓC THÚ CƯNG • PETCARE84",
  articleTitle: "Cẩm Nang Chăm Sóc Thú Cưng Toàn Diện",
  brandTagline: "Cộng Đồng Pet Sitter & Chăm Sóc Thú Cưng Hàng Đầu Việt Nam",
  publicUrlDisplay: "blog.petcare84.com",
  ctaBadge: "ĐỌC BÀI ĐẦY ĐỦ TẠI",
  ambientAudioSrc: null,
  scenes: [
    {
      sceneNumber: 1,
      layout: "hook",
      tag: "CẨM NANG PETCARE84",
      headline: "Chăm Sóc Thú Cưng Đúng Cách Mỗi Ngày",
      subheadline: "Kiến thức chuẩn thú y cho sen Việt và Expat",
      narrationVi: "Chăm sóc thú cưng đúng cách giúp boss luôn khỏe mạnh và hạnh phúc mỗi ngày.",
      factHighlight: null,
      imageSrc: null,
      secondaryImageSrc: null,
      audioSrc: null,
      durationInFrames: 150,
      motion: "zoom-in",
    },
    {
      sceneNumber: 2,
      layout: "outro",
      tag: "PETCARE84",
      headline: "Khám Phá Thêm Tại PetCare84 Blog",
      subheadline: "",
      narrationVi: "Đọc bài viết đầy đủ tại blog.petcare84.com.",
      factHighlight: null,
      imageSrc: null,
      secondaryImageSrc: null,
      audioSrc: null,
      durationInFrames: 120,
      motion: "zoom-out",
    },
  ],
};

const MAIMAINHO_DEFAULT: BlogShortVideoProps = {
  jobId: "preview-maimainho",
  brand: "maimainho",
  categoryLabel: "LƯU GIỮ KÝ ỨC • MÃI MÃI NHỚ",
  articleTitle: "Lưu Giữ Ký Ức Trọn Vẹn Theo Thời Gian",
  brandTagline: "Không Gian Tưởng Niệm Trang Trọng & Lưu Giữ Yêu Thương",
  publicUrlDisplay: "blog.maimainho.com",
  ctaBadge: "ĐỌC BÀI CHIA SẺ TẠI",
  ambientAudioSrc: null,
  scenes: [
    {
      sceneNumber: 1,
      layout: "hook",
      tag: "KÝ ỨC CÒN MÃI",
      headline: "Gìn Giữ Những Khoảnh Khắc Đáng Trân Trọng",
      subheadline: "Hành trình lưu giữ tình thương không bao giờ phai",
      narrationVi: "Những kỷ niệm đẹp luôn xứng đáng được nâng niu và lưu giữ trọn vẹn theo năm tháng.",
      factHighlight: null,
      imageSrc: null,
      secondaryImageSrc: null,
      audioSrc: null,
      durationInFrames: 150,
      motion: "zoom-in",
    },
    {
      sceneNumber: 2,
      layout: "outro",
      tag: "MÃI MÃI NHỚ",
      headline: "Đọc Trọn Vẹn Câu Chuyện Tại Mãi Mãi Nhớ",
      subheadline: "",
      narrationVi: "Đọc bài viết đầy đủ tại blog.maimainho.com.",
      factHighlight: null,
      imageSrc: null,
      secondaryImageSrc: null,
      audioSrc: null,
      durationInFrames: 120,
      motion: "zoom-out",
    },
  ],
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="PetCare84Short"
        component={BlogShortVideo}
        schema={BlogShortVideoPropsSchema}
        defaultProps={PETCARE84_DEFAULT}
        width={1080}
        height={1920}
        fps={FPS}
        durationInFrames={calculateTotalFrames(PETCARE84_DEFAULT.scenes)}
        calculateMetadata={({ props }) => ({
          durationInFrames: calculateTotalFrames(props.scenes),
          fps: FPS,
          width: 1080,
          height: 1920,
        })}
      />
      <Composition
        id="MaiMaiNhoShort"
        component={BlogShortVideo}
        schema={BlogShortVideoPropsSchema}
        defaultProps={MAIMAINHO_DEFAULT}
        width={1080}
        height={1920}
        fps={FPS}
        durationInFrames={calculateTotalFrames(MAIMAINHO_DEFAULT.scenes)}
        calculateMetadata={({ props }) => ({
          durationInFrames: calculateTotalFrames(props.scenes),
          fps: FPS,
          width: 1080,
          height: 1920,
        })}
      />
    </>
  );
};
