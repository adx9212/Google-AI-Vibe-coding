import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { Heart, MessageCircle, Plus, Send, X } from 'lucide-react';
import { SELLER_IMAGE_PRESETS } from '../data/catalog';
import {
  CommunityPost,
  PLUS_SIZES,
  PlusSize,
  PostCategory,
  PostComment,
  VALIDATION_LIMITS,
} from '../types';
import { EditorialImage } from './EditorialImage';

interface CommunityFeedProps {
  posts: CommunityPost[];
  likedPostIds: Set<string>;
  commentsByPost: Record<string, PostComment[]>;
  user: User | null;
  defaultSize: PlusSize;
  onSignIn: () => void;
  onCreatePost: (data: {
    authorSize: PlusSize;
    type: PostCategory;
    title: string;
    body: string;
    stylingTip: string;
    imageUrl: string;
  }) => Promise<void>;
  onToggleLike: (post: CommunityPost) => Promise<void>;
  onLoadComments: (postId: string) => Promise<void>;
  onAddComment: (post: CommunityPost, text: string) => Promise<void>;
}

const POST_TYPE_LABELS: Record<PostCategory, string> = {
  outfit: 'Inspiración de Outfit',
  styling_tip: 'Tip de Estilo',
  confidence: 'Amor Propio',
};

export function CommunityFeed({
  posts,
  likedPostIds,
  commentsByPost,
  user,
  defaultSize,
  onSignIn,
  onCreatePost,
  onToggleLike,
  onLoadComments,
  onAddComment,
}: CommunityFeedProps) {
  const [filter, setFilter] = useState<'all' | PostCategory>('all');
  const [composerOpen, setComposerOpen] = useState(false);

  const [postType, setPostType] = useState<PostCategory>('outfit');
  const [authorSize, setAuthorSize] = useState<PlusSize>(defaultSize);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [stylingTip, setStylingTip] = useState('');
  const [selectedImage, setSelectedImage] = useState<string>(
    SELLER_IMAGE_PRESETS[4].url
  );
  const [submitting, setSubmitting] = useState(false);
  const [composerError, setComposerError] = useState('');

  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [sendingCommentId, setSendingCommentId] = useState<string | null>(null);

  const filteredPosts =
    filter === 'all' ? posts : posts.filter((p) => p.type === filter);

  const handleOpenComments = async (post: CommunityPost) => {
    if (openCommentsId === post.id) {
      setOpenCommentsId(null);
      return;
    }
    setOpenCommentsId(post.id);
    if (!post.isCurated) {
      await onLoadComments(post.id);
    }
  };

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    setComposerError('');
    if (title.trim().length < 3 || body.trim().length < 10) {
      setComposerError('Agrega un título y comparte tu historia o consejo (mínimo 10 caracteres).');
      return;
    }
    setSubmitting(true);
    try {
      await onCreatePost({
        authorSize,
        type: postType,
        title: title.trim(),
        body: body.trim(),
        stylingTip: stylingTip.trim(),
        imageUrl: selectedImage,
      });
      setTitle('');
      setBody('');
      setStylingTip('');
      setComposerOpen(false);
    } catch {
      setComposerError('No pudimos publicar tu historia en este momento.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendComment = async (e: React.FormEvent, post: CommunityPost) => {
    e.preventDefault();
    const text = (commentDrafts[post.id] || '').trim();
    if (text.length < 2) return;
    setSendingCommentId(post.id);
    try {
      await onAddComment(post, text);
      setCommentDrafts((prev) => ({ ...prev, [post.id]: '' }));
    } finally {
      setSendingCommentId(null);
    }
  };

  return (
    <section className="max-w-[1280px] mx-auto px-6 py-12 space-y-10">
      {/* Encabezado de comunidad */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#E5E3DD] pb-8">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-medium text-[#6B2142]">
            Comunidad El Closet de Juli · Colombia
          </p>
          <h1 className="font-editorial text-3xl sm:text-5xl font-semibold text-[#161514] leading-tight">
            Inspiración de outfits, consejos reales y amor propio
          </h1>
          <p className="text-base text-[#57534E] leading-relaxed">
            Un espacio seguro creado por y para mujeres curvy en Colombia para celebrar cómo nos vestimos hoy, compartir trucos de proporción y recomendar nuestras prendas favoritas.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (user ? setComposerOpen((prev) => !prev) : onSignIn())}
          className="px-5 py-3 text-sm font-semibold bg-[#6B2142] text-white rounded-xl hover:bg-[#541833] transition-colors inline-flex items-center gap-2 self-start md:self-auto whitespace-nowrap shrink-0"
        >
          {composerOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{composerOpen ? 'Cerrar editor' : 'Compartir look o consejo'}</span>
        </button>
      </div>

      {/* Editor de nueva publicación */}
      {composerOpen && user && (
        <form
          onSubmit={handlePublishPost}
          className="bg-white border border-[#E5E3DD] rounded-2xl p-6 sm:p-8 space-y-5 max-w-3xl"
        >
          <h2 className="font-editorial text-xl font-semibold text-[#161514]">
            Comparte con la comunidad
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#161514]">Tema</span>
              <select
                value={postType}
                onChange={(e) => setPostType(e.target.value as PostCategory)}
                className="w-full px-3 py-2.5 text-sm bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg"
              >
                <option value="outfit">Inspiración de Outfit</option>
                <option value="styling_tip">Tip de Estilo</option>
                <option value="confidence">Amor Propio y Confianza</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#161514]">Tu talla de referencia</span>
              <select
                value={authorSize}
                onChange={(e) => setAuthorSize(e.target.value as PlusSize)}
                className="w-full px-3 py-2.5 text-sm bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg"
              >
                {PLUS_SIZES.map((s) => (
                  <option key={s} value={s}>
                    Talla {s}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#161514]">Titular</span>
            <input
              type="text"
              required
              maxLength={VALIDATION_LIMITS.maxPostTitle}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Mi fórmula favorita para usar blazers en clima cálido"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#6B2142]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#161514]">Tu historia o recomendación</span>
            <textarea
              rows={4}
              required
              maxLength={VALIDATION_LIMITS.maxPostBody}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Cuéntanos cómo combinaste tus prendas o qué te ayudó a sentirte segura hoy..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#6B2142]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#161514]">
              Consejo clave de estilismo (opcional)
            </span>
            <input
              type="text"
              maxLength={VALIDATION_LIMITS.maxStylingTip}
              value={stylingTip}
              onChange={(e) => setStylingTip(e.target.value)}
              placeholder="Ej. Remanga los puños del blazer para estilizar la silueta al instante."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg"
            />
          </label>

          <div className="space-y-2">
            <span className="text-xs font-medium text-[#161514] block">
              Elige una fotografía editorial para acompañar tu publicación
            </span>
            <div className="grid grid-cols-5 gap-2">
              {SELLER_IMAGE_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setSelectedImage(preset.url)}
                  className={`rounded-lg overflow-hidden border transition-all ${
                    selectedImage === preset.url
                      ? 'border-[#6B2142] ring-2 ring-[#6B2142]/20'
                      : 'border-[#E5E3DD] opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={preset.url}
                    alt={preset.label}
                    referrerPolicy="no-referrer"
                    className="w-full aspect-square object-cover object-top"
                  />
                </button>
              ))}
            </div>
          </div>

          {composerError && (
            <p className="text-xs text-[#991B1B] font-medium">{composerError}</p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              className="px-4 py-2.5 text-xs font-semibold text-[#57534E] hover:text-[#161514]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 text-xs font-semibold bg-[#6B2142] text-white rounded-xl hover:bg-[#541833] disabled:opacity-50"
            >
              {submitting ? 'Publicando...' : 'Publicar en comunidad'}
            </button>
          </div>
        </form>
      )}

      {/* Filtros segmentados */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F3F2EF] rounded-xl">
          {(
            [
              { id: 'all', label: 'Todas las historias' },
              { id: 'outfit', label: 'Outfits' },
              { id: 'styling_tip', label: 'Tips de Estilo' },
              { id: 'confidence', label: 'Amor Propio' },
            ] as { id: 'all' | PostCategory; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white text-[#161514] shadow-sm'
                  : 'text-[#57534E] hover:text-[#161514]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cuadrícula editorial del feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {filteredPosts.map((post) => {
          const liked = likedPostIds.has(post.id);
          const commentsOpen = openCommentsId === post.id;
          const postComments = commentsByPost[post.id] || [];

          return (
            <article
              key={post.id}
              className="bg-white border border-[#E5E3DD] rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                {post.imageUrl && (
                  <EditorialImage
                    src={post.imageUrl}
                    alt={post.title}
                    title={post.title}
                    aspectClass="aspect-[4/3]"
                  />
                )}
                <div className="p-6 sm:p-8 space-y-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                    <span className="font-semibold text-[#6B2142]">
                      {POST_TYPE_LABELS[post.type]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#161514] font-medium">{post.authorName}</span>
                    <span aria-hidden="true">·</span>
                    <span>Talla {post.authorSize}</span>
                    {post.authorCity && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{post.authorCity}</span>
                      </>
                    )}
                  </div>

                  <h2 className="font-editorial text-2xl font-semibold text-[#161514] leading-snug">
                    {post.title}
                  </h2>

                  <p className="text-sm text-[#57534E] leading-relaxed">
                    {post.body}
                  </p>

                  {post.stylingTip && (
                    <div className="p-4 rounded-xl bg-[#FAFAF8] border border-[#E5E3DD] space-y-1">
                      <span className="text-xs font-semibold text-[#6B2142]">
                        Clave de estilo
                      </span>
                      <p className="text-xs text-[#161514] leading-relaxed">
                        {post.stylingTip}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Acciones e hilo de comentarios */}
              <div className="px-6 sm:px-8 pb-6 pt-4 border-t border-[#E5E3DD] space-y-4">
                <div className="flex items-center gap-6 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => onToggleLike(post)}
                    className={`inline-flex items-center gap-1.5 transition-colors tabular-nums ${
                      liked ? 'text-[#6B2142]' : 'text-[#57534E] hover:text-[#161514]'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                    <span>{post.likesCount} me encanta</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenComments(post)}
                    className="inline-flex items-center gap-1.5 text-[#57534E] hover:text-[#161514] transition-colors tabular-nums"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>
                      {post.commentsCount} comentario{post.commentsCount === 1 ? '' : 's'}
                    </span>
                  </button>
                </div>

                {commentsOpen && (
                  <div className="space-y-3 pt-3 border-t border-[#E5E3DD]/70">
                    {postComments.length === 0 ? (
                      <p className="text-xs text-[#57534E]">
                        Sé la primera en dejar un mensaje bonito o hacer una pregunta sobre este look.
                      </p>
                    ) : (
                      <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                        {postComments.map((c) => (
                          <div key={c.id} className="text-xs bg-[#FAFAF8] p-3 rounded-lg">
                            <span className="font-semibold text-[#161514]">{c.authorName}: </span>
                            <span className="text-[#57534E]">{c.text}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {user ? (
                      <form
                        onSubmit={(e) => handleSendComment(e, post)}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          maxLength={VALIDATION_LIMITS.maxComment}
                          value={commentDrafts[post.id] || ''}
                          onChange={(e) =>
                            setCommentDrafts((prev) => ({
                              ...prev,
                              [post.id]: e.target.value,
                            }))
                          }
                          placeholder="Escribe un comentario respetuoso..."
                          className="flex-1 px-3 py-2 text-xs bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg focus:outline-none focus:border-[#6B2142]"
                        />
                        <button
                          type="submit"
                          disabled={sendingCommentId === post.id}
                          aria-label="Enviar comentario"
                          className="p-2 bg-[#161514] text-white rounded-lg hover:bg-[#6B2142] disabled:opacity-50"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={onSignIn}
                        className="text-xs font-semibold text-[#6B2142] underline underline-offset-4"
                      >
                        Inicia sesión para comentar
                      </button>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
