import type { ComponentProps } from "react";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";

function Anchor(props: ComponentProps<"a">) {
  const external = typeof props.href === "string" && /^https?:\/\//.test(props.href);
  return (
    <a
      {...props}
      {...(external ? { target: "_blank", rel: "noreferrer noopener" } : {})}
    />
  );
}

const components = {
  a: Anchor,
  h2: (props: ComponentProps<"h2">) => <h2 {...props} />,
  h3: (props: ComponentProps<"h3">) => <h3 {...props} />,
  p: (props: ComponentProps<"p">) => <p className="text-lg leading-relaxed" {...props} />,
  ul: (props: ComponentProps<"ul">) => <ul className="text-lg leading-relaxed" {...props} />,
  ol: (props: ComponentProps<"ol">) => <ol className="text-lg leading-relaxed" {...props} />,
  blockquote: (props: ComponentProps<"blockquote">) => <blockquote {...props} />,
  pre: (props: ComponentProps<"pre">) => <pre {...props} />,
  code: (props: ComponentProps<"code">) => <code {...props} />,
};

export function PostBody({ source }: { source: string }) {
  return (
    <div className="mdx max-w-2xl">
      <MDXRemote
        source={source}
        components={components}
        options={{ mdxOptions: { remarkPlugins: [remarkGfm] } }}
      />
    </div>
  );
}
