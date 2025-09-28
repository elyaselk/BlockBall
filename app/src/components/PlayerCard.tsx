import { Player } from '@/types/player';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

// Build a safe filename from the player's name (lowercase, no accents/spaces/punct)
function slugifyName(name: string) {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')  // remove accents
    .replace(/[^a-z0-9]+/g, '')      // keep letters & digits only (removes spaces)
    .trim();
}

// For display: lowercase + remove whitespaces ONLY
function compactLower(name: string) {
  return name.toLowerCase().replace(/\s+/g, '');
}

interface PlayerCardProps {
  player: Player;
  showPrice?: boolean;
  showActions?: boolean;
  onAddToTeam?: (player: Player) => void;
  onBuy?: (player: Player) => void;
}

const PlayerCard = ({
  player,
  showPrice = false,
  showActions = false,
  onAddToTeam,
  onBuy,
}: PlayerCardProps) => {
  const displayName = compactLower(player.name);

  return (
    <Card
      className="
        p-2 transition-all duration-300 hover:scale-105
        bg-gaming-gold text-gaming-gold-foreground
        border-gaming-gold/60 relative overflow-hidden
        shadow-[0_10px_30px_-10px_rgba(0,0,0,0.45)]
      "
    >
      <div className="space-y-1">
        {/* Rating in top-left corner */}
        <div className="absolute top-1 left-1 bg-gaming-gold text-gaming-gold-foreground rounded px-1 text-xs font-bold">
          {player.overall}
        </div>

        {/* Player image: /{slug}.png with fallback to /image.png */}
        <div className="aspect-square rounded mt-4 relative">
          <img
            src={`/${slugifyName(player.name)}.png`}   // e.g. Foden -> /foden.png
            alt={player.name}
            className="absolute inset-0 w-full h-full object-contain p-2"
            loading="lazy"
            draggable={false}
            onError={(e) => {
              const img = e.currentTarget as HTMLImageElement;
              if (!img.dataset.fallback) {
                img.dataset.fallback = '1';
                img.src = '/image.png';                // fallback image in /public
              }
            }}
          />
        </div>

        {/* Player info (lowercase, no spaces) */}
        <div className="text-center space-y-1">
          <h3 className="font-bold text-sm truncate">{displayName}</h3>
          {showPrice && <div className="font-bold text-xs">{player.price} BBC</div>}
        </div>

        {showActions && (
          <div className="flex gap-1">
            {onAddToTeam && (
              <Button
                size="sm"
                variant="secondary"
                className="flex-1 text-xs h-6"
                onClick={() => onAddToTeam(player)}
              >
                Add
              </Button>
            )}
            {onBuy && (
              <Button
                size="sm"
                className="flex-1 bg-gaming-gold-foreground/90 hover:bg-gaming-gold-foreground text-gaming-gold text-xs h-6"
                onClick={() => onBuy(player)}
              >
                Buy
              </Button>
            )}
          </div>
        )}
      </div>
    </Card>
  );
};

export default PlayerCard;
